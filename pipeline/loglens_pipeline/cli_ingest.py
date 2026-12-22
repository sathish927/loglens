"""CLI bridge for Next.js /api/payments/ingest to run live AWS S3 pipeline batches
and persist per-merchant transaction ledgers in S3."""

from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import boto3
from botocore.exceptions import ClientError

PIPELINE_ROOT = Path(__file__).resolve().parents[1]
if str(PIPELINE_ROOT) not in sys.path:
    sys.path.insert(0, str(PIPELINE_ROOT))

from loglens_pipeline.aws_runner import run_aws_batch
from loglens_pipeline.rules import (
    build_layman_advisory,
    compute_signature,
    map_taxonomy,
    sanitize_record,
    validate_record,
)


def _load_env() -> None:
    env_path = PIPELINE_ROOT / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip())


def _append_merchant_ledger(
    s3: Any,
    bucket: str,
    merchant_id: str,
    new_entries: list[dict[str, Any]],
) -> None:
    if not new_entries:
        return
    key = f"merchants/{merchant_id}/transactions.json"
    existing: list[dict[str, Any]] = []
    try:
        obj = s3.get_object(Bucket=bucket, Key=key)
        existing = json.loads(obj["Body"].read().decode("utf-8"))
        if not isinstance(existing, list):
            existing = []
    except ClientError:
        existing = []

    combined = (new_entries + existing)[:100]
    s3.put_object(
        Bucket=bucket,
        Key=key,
        Body=json.dumps(combined, separators=(",", ":")).encode("utf-8"),
        ContentType="application/json",
    )


def main() -> None:
    _load_env()
    payload = json.loads(sys.stdin.read() or "{}")
    records = payload.get("records", [])
    prev_windows = payload.get("previous_six_windows", [2, 3, 2, 3, 2, 3])
    merchant_id = payload.get("merchant_id")

    result = run_aws_batch(records, prev_windows)

    bucket = os.environ.get("LOGLENS_S3_BUCKET", "loglens-events89")
    region = os.environ.get("AWS_REGION", "us-east-1")
    mode = os.environ.get("LOGLENS_MODE", "s3_only")

    sanitized_preview: list[dict[str, Any]] = []
    taxonomy_counts: dict[str, int] = {}
    merchant_entries: dict[str, list[dict[str, Any]]] = {}

    for rec in records:
        ok, _ = validate_record(rec)
        if not ok:
            continue
        clean = sanitize_record(rec)
        cat = map_taxonomy(clean["error_code"])
        sig = compute_signature(clean["service"], clean["error_code"], clean["message"])
        clean["category"] = cat
        clean["signature"] = sig
        taxonomy_counts[cat] = taxonomy_counts.get(cat, 0) + 1
        sanitized_preview.append(clean)

        meta = clean.get("meta", {})
        mid = str(meta.get("merchant_id") or merchant_id or "").strip()
        if mid:
            is_ok = clean["level"] in ("INFO", "DEBUG") and clean["error_code"] == "OK"
            adv = build_layman_advisory(
                error_code=clean["error_code"],
                category=cat,
                count=0 if is_ok else 1,
                is_spike=result["is_spike"],
            )
            status = (
                "success"
                if is_ok
                else ("delayed" if cat in ("timeout", "network") else "failed")
            )
            merchant_entries.setdefault(mid, []).append(
                {
                    "id": clean["trace_id"],
                    "ts": clean["ts"],
                    "merchantId": mid,
                    "orderId": str(meta.get("order_id") or clean["trace_id"]),
                    "amountInr": meta.get("amount_inr", 0),
                    "rail": str(meta.get("rail") or "UPI"),
                    "status": status,
                    "errorCode": clean["error_code"],
                    "category": cat,
                    "signature": sig,
                    "sanitizedMessage": clean["message"],
                    "s3RawKey": result.get("raw_key"),
                    "report": {
                        "headline": adv.headline,
                        "whatHappened": adv.what_happened,
                        "guidance": adv.guidance,
                        "doubleChargeRisk": adv.double_charge_risk,
                        "privacyNote": "All card numbers, UPI tokens, and emails were automatically removed before saving.",
                    },
                }
            )

    if merchant_entries:
        s3 = boto3.client("s3", region_name=region)
        for mid, entries in merchant_entries.items():
            _append_merchant_ledger(s3, bucket, mid, entries)

    error_recs = [r for r in sanitized_preview if r["level"] in ("ERROR", "FATAL")]
    top_err = error_recs[0] if error_recs else None
    advisory = build_layman_advisory(
        error_code=top_err["error_code"] if top_err else "OK",
        category=top_err["category"] if top_err else "unknown",
        count=len(error_recs),
        is_spike=result["is_spike"],
    )

    output = {
        "aws": {
            "connected": True,
            "mode": mode,
            "region": region,
            "bucket": bucket,
            "rawKey": result.get("raw_key"),
            "rejectedKey": result.get("rejected_key"),
            "heartbeatKey": "state/heartbeat.json",
            "alertKeys": result.get("alert_keys", []),
            "capturedAt": result.get("captured_at", datetime.now(timezone.utc).isoformat()),
        },
        "laymanReport": {
            "headline": advisory.headline,
            "whatHappened": advisory.what_happened,
            "guidance": advisory.guidance,
            "doubleChargeRisk": advisory.double_charge_risk,
            "affectedSummary": advisory.affected_summary,
            "privacyNote": "All card numbers, UPI tokens, and emails were automatically removed before saving.",
        },
        "metrics": {
            "validCount": result["valid_count"],
            "rejectedCount": result["rejected_count"],
            "errorCount": result["error_count"],
            "isSpike": result["is_spike"],
            "baselineAvg": result["baseline_avg"],
            "spikePercent": (
                round(((result["error_count"] - result["baseline_avg"]) / result["baseline_avg"]) * 100)
                if result["baseline_avg"] > 0
                else 0
            ),
            "taxonomyCounts": taxonomy_counts,
        },
        "digests": result["digests"],
        "sanitizedPreview": sanitized_preview[-8:],
    }
    print(json.dumps(output))


if __name__ == "__main__":
    main()
