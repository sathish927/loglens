"""Storage helpers for gzip compression, S3 5 GB byte-budget enforcement, and DynamoDB TTL."""

from __future__ import annotations

import gzip
import json
from datetime import datetime, timedelta, timezone
from typing import Any, Mapping, Protocol, Sequence

DEFAULT_MAX_BUCKET_BYTES = 5 * 1024 * 1024 * 1024  # 5 GB


class S3ClientProtocol(Protocol):
    def put_object(self, *, Bucket: str, Key: str, Body: bytes, ContentType: str) -> Any: ...


class BudgetExceededError(RuntimeError):
    """Raised when uploading would exceed the configured S3 byte budget."""


def gzip_ndjson(records: Sequence[Mapping[str, Any]]) -> bytes:
    """Serialize records as newline-delimited JSON and gzip-compress them."""
    lines = "\n".join(json.dumps(r, separators=(",", ":"), sort_keys=True) for r in records)
    return gzip.compress(lines.encode("utf-8"))


class BudgetedS3Uploader:
    """Uploads gzipped raw/ and rejected/ batches while enforcing a hard S3 byte budget."""

    def __init__(
        self,
        s3_client: S3ClientProtocol,
        bucket: str,
        current_bytes: int = 0,
        max_bytes: int = DEFAULT_MAX_BUCKET_BYTES,
    ) -> None:
        self.s3 = s3_client
        self.bucket = bucket
        self.current_bytes = current_bytes
        self.max_bytes = max_bytes

    def upload_batch(
        self,
        prefix: str,
        key_suffix: str,
        records: Sequence[Mapping[str, Any]],
    ) -> str:
        if prefix not in ("raw", "rejected"):
            raise ValueError("prefix must be 'raw' or 'rejected'")
        payload = gzip_ndjson(records)
        if self.current_bytes + len(payload) > self.max_bytes:
            raise BudgetExceededError(
                f"Upload of {len(payload)} bytes would exceed {self.max_bytes} byte budget"
            )
        key = f"{prefix}/{key_suffix}.ndjson.gz"
        self.s3.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=payload,
            ContentType="application/gzip",
        )
        self.current_bytes += len(payload)
        return key


def compute_dynamodb_ttl(now: datetime, retention_days: int = 14) -> int:
    """Return Unix epoch seconds for DynamoDB TTL expiration."""
    return int((now.astimezone(timezone.utc) + timedelta(days=retention_days)).timestamp())
