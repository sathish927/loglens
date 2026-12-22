"""Fetch per-merchant processed transactions from AWS S3."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import boto3
from botocore.exceptions import ClientError

PIPELINE_ROOT = Path(__file__).resolve().parents[1]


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


def main() -> None:
    _load_env()
    payload = json.loads(sys.stdin.read() or "{}")
    merchant_id = str(payload.get("merchant_id") or "").strip()
    if not merchant_id:
        print(json.dumps({"transactions": [], "bucket": os.environ.get("LOGLENS_S3_BUCKET", "loglens-events89")}))
        return

    bucket = os.environ.get("LOGLENS_S3_BUCKET", "loglens-events89")
    region = os.environ.get("AWS_REGION", "us-east-1")
    key = f"merchants/{merchant_id}/transactions.json"

    s3 = boto3.client("s3", region_name=region)
    transactions = []
    try:
        obj = s3.get_object(Bucket=bucket, Key=key)
        data = json.loads(obj["Body"].read().decode("utf-8"))
        if isinstance(data, list):
            transactions = data
    except ClientError:
        transactions = []

    print(
        json.dumps(
            {
                "bucket": bucket,
                "region": region,
                "ledgerKey": key,
                "transactions": transactions,
            }
        )
    )


if __name__ == "__main__":
    main()
