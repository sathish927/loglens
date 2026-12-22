"""End-to-end deterministic log batch processor."""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any, Mapping, Sequence

from loglens_pipeline.rules import (
    build_digest,
    compute_signature,
    detect_spike,
    is_recurring,
    map_taxonomy,
    parse_iso_utc,
    sanitize_record,
    should_emit_alert,
    validate_record,
)
from loglens_pipeline.storage import BudgetedS3Uploader


def process_batch(
    raw_records: Sequence[Mapping[str, Any]],
    previous_six_windows: Sequence[int],
    now: datetime | None = None,
    uploader: BudgetedS3Uploader | None = None,
    alert_cooldowns: dict[str, datetime] | None = None,
) -> dict[str, Any]:
    """Validate, sanitize, classify, detect spikes/recurrence, and build alert digests."""
    now_dt = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
    cooldowns = alert_cooldowns if alert_cooldowns is not None else {}

    valid_records: list[dict[str, Any]] = []
    rejected_records: list[dict[str, Any]] = []

    for rec in raw_records:
        ok, reason = validate_record(rec)
        if not ok:
            rejected_records.append({"raw": dict(rec), "reason": reason})
            continue
        sanitized = sanitize_record(rec)
        sanitized["category"] = map_taxonomy(sanitized["error_code"])
        sanitized["signature"] = compute_signature(
            sanitized["service"],
            sanitized["error_code"],
            sanitized["message"],
        )
        valid_records.append(sanitized)

    raw_key: str | None = None
    rejected_key: str | None = None
    if uploader is not None:
        stamp = now_dt.strftime("%Y/%m/%d/%H%M%S")
        if valid_records:
            raw_key = uploader.upload_batch("raw", stamp, valid_records)
        if rejected_records:
            rejected_key = uploader.upload_batch("rejected", stamp, rejected_records)

    error_records = [r for r in valid_records if r["level"] in ("ERROR", "FATAL")]
    is_spike, baseline_avg = detect_spike(len(error_records), previous_six_windows)

    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for err in error_records:
        grouped[err["signature"]].append(err)

    digests: list[str] = []
    for sig, group in grouped.items():
        timestamps = [parse_iso_utc(item["ts"]) for item in group]
        recurring = is_recurring(timestamps, now_dt)
        if (is_spike or recurring) and should_emit_alert(cooldowns.get(sig), now_dt):
            first_seen = min(timestamps)
            sample = group[0]
            digest = build_digest(
                service=sample["service"],
                error_code=sample["error_code"],
                category=sample["category"],
                since_when=first_seen,
                count=len(group),
                sample_message=sample["message"],
                now=now_dt,
            )
            digests.append(digest.format_text())
            cooldowns[sig] = now_dt

    return {
        "valid_count": len(valid_records),
        "rejected_count": len(rejected_records),
        "error_count": len(error_records),
        "is_spike": is_spike,
        "baseline_avg": baseline_avg,
        "digests": digests,
        "raw_key": raw_key,
        "rejected_key": rejected_key,
    }
