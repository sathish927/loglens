"""Deterministic log validation, classification, spike/recurrence rules, and SNS digest formatting."""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any, Mapping, Sequence

VALID_LEVELS = frozenset({"DEBUG", "INFO", "WARN", "ERROR", "FATAL"})
REQUIRED_FIELDS = ("ts", "service", "level", "message", "error_code", "trace_id", "meta")

TAXONOMY_PREFIXES: tuple[tuple[str, str], ...] = (
    ("AUTH_", "auth"),
    ("DB_", "database"),
    ("SQL_", "database"),
    ("NET_", "network"),
    ("CONN_", "network"),
    ("TIMEOUT_", "timeout"),
    ("GATEWAY_TIMEOUT", "timeout"),
    ("VAL_", "validation"),
    ("SCHEMA_", "validation"),
)

_BEARER_RE = re.compile(r"(bearer\s+)[a-zA-Z0-9._-]+", re.IGNORECASE)
_KV_SECRET_RE = re.compile(
    r"(token|password|secret|api_key|cvv|card_number|upi_token)=([^\s&]+)",
    re.IGNORECASE,
)
_CARD_RE = re.compile(r"\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{1,7}\b")
_EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
_UUID_RE = re.compile(
    r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b",
    re.IGNORECASE,
)
_NUM_RE = re.compile(r"\d+")


def parse_iso_utc(ts: str) -> datetime:
    """Parse an ISO-8601 UTC timestamp into a timezone-aware UTC datetime."""
    if not isinstance(ts, str) or not ts:
        raise ValueError("Timestamp must be a non-empty string")
    normalized = ts.replace("Z", "+00:00")
    dt = datetime.fromisoformat(normalized)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def strip_secrets_and_pii(text: str) -> str:
    """Redact bearer tokens, key=value secrets, card numbers, and email addresses."""
    sanitized = _BEARER_RE.sub(r"\1[REDACTED]", text)
    sanitized = _KV_SECRET_RE.sub(r"\1=[REDACTED]", sanitized)
    sanitized = _CARD_RE.sub("[CARD_REDACTED]", sanitized)
    sanitized = _EMAIL_RE.sub("[EMAIL]", sanitized)
    return sanitized


def validate_record(raw: Mapping[str, Any]) -> tuple[bool, str | None]:
    """Validate a raw log record against the canonical LogLens JSON schema."""
    if not isinstance(raw, Mapping):
        return False, "Record must be a mapping"
    for field in REQUIRED_FIELDS:
        if field not in raw:
            return False, f"Missing required field: {field}"

    try:
        parse_iso_utc(raw["ts"])
    except Exception:
        return False, "Invalid ISO-8601 timestamp"

    if not isinstance(raw["service"], str) or not raw["service"].strip():
        return False, "Invalid service"
    if raw["level"] not in VALID_LEVELS:
        return False, f"Invalid level: {raw['level']}"
    if not isinstance(raw["message"], str):
        return False, "Invalid message"
    if not isinstance(raw["error_code"], str):
        return False, "Invalid error_code"
    if not isinstance(raw["trace_id"], str):
        return False, "Invalid trace_id"
    if not isinstance(raw["meta"], Mapping):
        return False, "Invalid meta"

    return True, None


def sanitize_record(raw: Mapping[str, Any]) -> dict[str, Any]:
    """Return a copy of a valid record with secrets and PII stripped."""
    sanitized_meta = {
        k: strip_secrets_and_pii(v) if isinstance(v, str) else v
        for k, v in raw["meta"].items()
    }
    return {
        "ts": raw["ts"],
        "service": raw["service"],
        "level": raw["level"],
        "message": strip_secrets_and_pii(raw["message"]),
        "error_code": raw["error_code"],
        "trace_id": raw["trace_id"],
        "meta": sanitized_meta,
    }


def map_taxonomy(error_code: str) -> str:
    """Map an error_code prefix to a canonical LogLens taxonomy category."""
    upper = (error_code or "").upper()
    normalized = upper.removeprefix("PAYMENT_")
    for prefix, category in TAXONOMY_PREFIXES:
        if upper.startswith(prefix) or normalized.startswith(prefix):
            return category
    if "TIMEOUT" in upper:
        return "timeout"
    return "unknown"


def normalize_message(message: str) -> str:
    """Normalize a message by stripping secrets/PII, UUIDs, and numbers."""
    cleaned = strip_secrets_and_pii(message)
    cleaned = _UUID_RE.sub("<UUID>", cleaned)
    cleaned = _NUM_RE.sub("<N>", cleaned)
    return cleaned.strip().lower()


def compute_signature(service: str, error_code: str, message: str) -> str:
    """Compute a stable SHA-256 prefix signature for grouping identical failures."""
    payload = f"{service.lower()}|{error_code.upper()}|{normalize_message(message)}"
    digest = hashlib.sha256(payload.encode("utf-8")).hexdigest()[:12]
    return f"sig_{digest}"


def is_recurring(
    timestamps: Sequence[datetime],
    now: datetime,
    threshold: int = 5,
    window_minutes: int = 10,
) -> bool:
    """Return True if at least `threshold` occurrences happened within `window_minutes`."""
    cutoff = now - timedelta(minutes=window_minutes)
    recent = [ts for ts in timestamps if cutoff <= ts <= now]
    return len(recent) >= threshold


def detect_spike(
    current_window_errors: int,
    previous_six_windows: Sequence[int],
    min_errors: int = 10,
    multiplier: float = 3.0,
) -> tuple[bool, float]:
    """Return (is_spike, baseline_avg) using the 3x over 6 previous 5-min windows rule."""
    if len(previous_six_windows) != 6:
        raise ValueError("previous_six_windows must contain exactly 6 counts")
    baseline_avg = sum(previous_six_windows) / 6.0
    if current_window_errors < min_errors or baseline_avg <= 0:
        return False, round(baseline_avg, 2)
    return current_window_errors >= baseline_avg * multiplier, round(baseline_avg, 2)


def should_emit_alert(
    last_alert_at: datetime | None,
    now: datetime,
    cooldown_minutes: int = 30,
) -> bool:
    """Enforce at most one alert per signature per 30 minutes."""
    if last_alert_at is None:
        return True
    return (now - last_alert_at) >= timedelta(minutes=cooldown_minutes)


def is_heartbeat_stale(
    last_heartbeat: datetime | None,
    now: datetime,
    max_age_minutes: int = 10,
) -> bool:
    """Return True if the processor heartbeat is missing or older than max_age_minutes."""
    if last_heartbeat is None:
        return True
    return (now - last_heartbeat) > timedelta(minutes=max_age_minutes)


@dataclass(frozen=True)
class DiagnosticDigest:
    what: str
    where: str
    since_when: str
    count: int
    sample: str
    next_check: str

    def format_text(self) -> str:
        return (
            f"[LogLens Alert]\n"
            f"What: {self.what}\n"
            f"Where: {self.where}\n"
            f"Since when: {self.since_when}\n"
            f"Count: {self.count}\n"
            f"Sample: {self.sample}\n"
            f"Next check: {self.next_check}"
        )


def build_digest(
    service: str,
    error_code: str,
    category: str,
    since_when: datetime,
    count: int,
    sample_message: str,
    now: datetime,
    check_interval_minutes: int = 5,
) -> DiagnosticDigest:
    """Create a structured diagnostic digest for SNS email delivery."""
    next_check_dt = now + timedelta(minutes=check_interval_minutes)
    return DiagnosticDigest(
        what=f"{error_code} ({category})",
        where=service,
        since_when=since_when.astimezone(timezone.utc).isoformat(),
        count=count,
        sample=strip_secrets_and_pii(sample_message),
        next_check=next_check_dt.astimezone(timezone.utc).isoformat(),
    )


@dataclass(frozen=True)
class LaymanAdvisory:
    headline: str
    what_happened: str
    guidance: str
    double_charge_risk: str
    affected_summary: str


def build_layman_advisory(
    error_code: str,
    category: str,
    count: int,
    is_spike: bool,
) -> LaymanAdvisory:
    """Translate deterministic error codes into plain-language guidance for merchants and citizens."""
    upper = (error_code or "").upper()
    if count == 0 or upper == "OK":
        return LaymanAdvisory(
            headline="All payments are going through smoothly",
            what_happened="Transactions are settling normally with no delays or failed confirmations.",
            guidance="No action needed. Normal checkout operations can continue.",
            double_charge_risk="None",
            affected_summary="0 affected transactions",
        )
    if "TIMEOUT" in upper or category == "timeout":
        return LaymanAdvisory(
            headline="Payment confirmations are delayed",
            what_happened="The payment network is taking longer than usual to confirm transactions, even though money may already be on hold.",
            guidance="Ask customers to wait 5 minutes before trying again. Do not ask them to pay twice — pending payments will settle automatically.",
            double_charge_risk="High if retried immediately" if is_spike else "Moderate",
            affected_summary=f"{count} delayed payment attempts in the last 5 minutes",
        )
    if category == "network":
        return LaymanAdvisory(
            headline="Payment receipts are arriving late",
            what_happened="Unstable network connections are delaying confirmation messages between the bank and the merchant.",
            guidance="Verify the customer's bank SMS before retrying a payment. Pending receipts will sync automatically once the connection stabilizes.",
            double_charge_risk="Moderate",
            affected_summary=f"{count} delayed receipt confirmations",
        )
    if category == "validation":
        return LaymanAdvisory(
            headline="Card or account details could not be verified",
            what_happened="Several transactions were declined due to expired cards or mismatched verification details.",
            guidance="Ask customers to check their card expiry date or switch to another payment method like UPI.",
            double_charge_risk="Low (declined before debit)",
            affected_summary=f"{count} declined payment attempts",
        )
    return LaymanAdvisory(
        headline="Unusual payment errors detected",
        what_happened="The payment service reported repeated failures that require technical review.",
        guidance="Pause automated retries and check the status again in 5 minutes.",
        double_charge_risk="Moderate",
        affected_summary=f"{count} affected payment attempts",
    )
