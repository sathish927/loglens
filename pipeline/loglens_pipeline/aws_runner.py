"""AWS EC2 runtime entrypoint connecting BudgetedS3Uploader, DynamoDB TTL/heartbeat, and SNS digests.

Uses the EC2 IAM Instance Role or local AWS profile automatically via boto3's
default credential chain (no access keys in code).

Supports:
- LOGLENS_MODE=full (default): S3 + DynamoDB (TTL/heartbeat) + SNS email digests
- LOGLENS_MODE=s3_only: S3-only mode for SCP-restricted accounts (stores raw/,
  rejected/, state/heartbeat.json, and alerts/ in the S3 bucket).
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any, Mapping, Sequence

from loglens_pipeline.processor import process_batch
from loglens_pipeline.storage import (
    DEFAULT_MAX_BUCKET_BYTES,
    BudgetedS3Uploader,
    compute_dynamodb_ttl,
)


def run_aws_batch(
    raw_records: Sequence[Mapping[str, Any]],
    previous_six_windows: Sequence[int],
) -> dict[str, Any]:
    """Run one batch against live AWS S3 (and DynamoDB/SNS when LOGLENS_MODE=full)."""
    import boto3

    region = os.environ.get("AWS_REGION", "us-east-1")
    bucket = os.environ["LOGLENS_S3_BUCKET"]
    mode = os.environ.get("LOGLENS_MODE", "full").lower()
    max_bytes = int(os.environ.get("LOGLENS_S3_MAX_BYTES", DEFAULT_MAX_BUCKET_BYTES))

    s3 = boto3.client("s3", region_name=region)
    now_dt = datetime.now(timezone.utc)

    # Estimate current bucket usage for the < 5 GB hard budget
    current_bytes = 0
    paginator = s3.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=bucket):
        for obj in page.get("Contents", []):
            current_bytes += int(obj.get("Size", 0))

    uploader = BudgetedS3Uploader(
        s3_client=s3,
        bucket=bucket,
        current_bytes=current_bytes,
        max_bytes=max_bytes,
    )

    result = process_batch(
        raw_records=raw_records,
        previous_six_windows=previous_six_windows,
        now=now_dt,
        uploader=uploader,
    )

    if mode == "s3_only":
        # Store processor heartbeat and alert digests in S3
        s3.put_object(
            Bucket=bucket,
            Key="state/heartbeat.json",
            Body=json.dumps(
                {"status": "ok", "ts": now_dt.isoformat()}
            ).encode("utf-8"),
            ContentType="application/json",
        )
        alert_keys: list[str] = []
        stamp = now_dt.strftime("%Y/%m/%d/%H%M%S")
        for idx, digest_text in enumerate(result["digests"]):
            alert_key = f"alerts/{stamp}-{idx}.txt"
            s3.put_object(
                Bucket=bucket,
                Key=alert_key,
                Body=digest_text.encode("utf-8"),
                ContentType="text/plain",
            )
            alert_keys.append(alert_key)
        result["alert_keys"] = alert_keys
        result["captured_at"] = now_dt.isoformat()
        return result

    table_name = os.environ["LOGLENS_DDB_TABLE"]
    topic_arn = os.environ["LOGLENS_SNS_TOPIC_ARN"]

    dynamodb = boto3.resource("dynamodb", region_name=region)
    sns = boto3.client("sns", region_name=region)

    table = dynamodb.Table(table_name)
    table.put_item(
        Item={
            "pk": "HEARTBEAT#processor",
            "sk": now_dt.isoformat(),
            "status": "ok",
            "ttl": compute_dynamodb_ttl(now_dt, retention_days=14),
        }
    )

    for digest_text in result["digests"]:
        sns.publish(
            TopicArn=topic_arn,
            Subject="LogLens Diagnostic Alert",
            Message=digest_text,
        )

    return result
