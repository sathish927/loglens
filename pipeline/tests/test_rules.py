import gzip
import json
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from loglens_pipeline.processor import process_batch
from loglens_pipeline.rules import (
    build_digest,
    compute_signature,
    detect_spike,
    is_heartbeat_stale,
    is_recurring,
    map_taxonomy,
    should_emit_alert,
    strip_secrets_and_pii,
    validate_record,
)
from loglens_pipeline.storage import (
    BudgetExceededError,
    BudgetedS3Uploader,
    compute_dynamodb_ttl,
)


class FakeS3:
    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}

    def put_object(self, *, Bucket: str, Key: str, Body: bytes, ContentType: str) -> None:
        self.objects[f"{Bucket}/{Key}"] = Body


class PipelineRulesTests(unittest.TestCase):
    def test_schema_validation_and_rejection(self) -> None:
        valid = {
            "ts": "2026-12-21T14:00:00Z",
            "service": "auth",
            "level": "ERROR",
            "message": "Token timeout",
            "error_code": "AUTH_TOKEN_TIMEOUT",
            "trace_id": "tr_1",
            "meta": {},
        }
        self.assertEqual(validate_record(valid), (True, None))

        bad_level = {**valid, "level": "TRACE"}
        ok, reason = validate_record(bad_level)
        self.assertFalse(ok)
        self.assertIn("Invalid level", reason or "")

        missing = {"ts": "2026-12-21T14:00:00Z"}
        self.assertFalse(validate_record(missing)[0])

    def test_strip_secrets_and_pii(self) -> None:
        raw = "Failed for user alice@example.com with Bearer abc.123.xyz token=secret99 password=pass1"
        cleaned = strip_secrets_and_pii(raw)
        self.assertNotIn("alice@example.com", cleaned)
        self.assertNotIn("abc.123.xyz", cleaned)
        self.assertNotIn("secret99", cleaned)
        self.assertNotIn("pass1", cleaned)
        self.assertIn("[EMAIL]", cleaned)
        self.assertIn("[REDACTED]", cleaned)

    def test_taxonomy_mapping(self) -> None:
        self.assertEqual(map_taxonomy("AUTH_TOKEN_TIMEOUT"), "auth")
        self.assertEqual(map_taxonomy("DB_CONN_REFUSED"), "database")
        self.assertEqual(map_taxonomy("NET_RESET"), "network")
        self.assertEqual(map_taxonomy("GATEWAY_TIMEOUT"), "timeout")
        self.assertEqual(map_taxonomy("VAL_MISSING_FIELD"), "validation")
        self.assertEqual(map_taxonomy("SOMETHING_ELSE"), "unknown")

    def test_signature_ignores_numbers_and_uuids(self) -> None:
        s1 = compute_signature(
            "auth",
            "AUTH_TOKEN_TIMEOUT",
            "Timeout after 3000ms for request 123e4567-e89b-12d3-a456-426614174000",
        )
        s2 = compute_signature(
            "auth",
            "AUTH_TOKEN_TIMEOUT",
            "Timeout after 4500ms for request 999e4567-e89b-12d3-a456-426614174999",
        )
        self.assertEqual(s1, s2)

    def test_recurring_rule_five_in_ten_minutes(self) -> None:
        now = datetime(2026, 12, 21, 14, 30, tzinfo=timezone.utc)
        four = [now - timedelta(minutes=i) for i in range(4)]
        five = [now - timedelta(minutes=i) for i in range(5)]
        old = [now - timedelta(minutes=15) for _ in range(6)]
        self.assertFalse(is_recurring(four, now))
        self.assertTrue(is_recurring(five, now))
        self.assertFalse(is_recurring(old, now))

    def test_spike_rule_three_x_and_min_ten(self) -> None:
        # avg = 3.0, 3x = 9, but min_errors=10
        self.assertEqual(detect_spike(9, [3, 3, 3, 3, 3, 3]), (False, 3.0))
        self.assertEqual(detect_spike(10, [3, 3, 3, 3, 3, 3]), (True, 3.0))
        # avg = 5.0, 3x = 15 -> 14 is False, 15 is True
        self.assertEqual(detect_spike(14, [5, 5, 5, 5, 5, 5]), (False, 5.0))
        self.assertEqual(detect_spike(15, [5, 5, 5, 5, 5, 5]), (True, 5.0))

    def test_alert_cooldown_thirty_minutes(self) -> None:
        now = datetime(2026, 12, 21, 14, 30, tzinfo=timezone.utc)
        self.assertTrue(should_emit_alert(None, now))
        self.assertFalse(should_emit_alert(now - timedelta(minutes=29), now))
        self.assertTrue(should_emit_alert(now - timedelta(minutes=30), now))

    def test_heartbeat_staleness(self) -> None:
        now = datetime(2026, 12, 21, 14, 30, tzinfo=timezone.utc)
        self.assertTrue(is_heartbeat_stale(None, now))
        self.assertFalse(is_heartbeat_stale(now - timedelta(minutes=5), now))
        self.assertTrue(is_heartbeat_stale(now - timedelta(minutes=11), now))

    def test_digest_contains_required_fields(self) -> None:
        now = datetime(2026, 12, 21, 14, 30, tzinfo=timezone.utc)
        text = build_digest(
            service="auth",
            error_code="AUTH_TOKEN_TIMEOUT",
            category="auth",
            since_when=now - timedelta(minutes=4),
            count=12,
            sample_message="Timeout token=secret123",
            now=now,
        ).format_text()
        for label in ("What:", "Where:", "Since when:", "Count:", "Sample:", "Next check:"):
            self.assertIn(label, text)
        self.assertNotIn("secret123", text)

    def test_s3_byte_budget_and_gzip(self) -> None:
        s3 = FakeS3()
        uploader = BudgetedS3Uploader(s3, bucket="loglens-logs-prod", max_bytes=60)
        key = uploader.upload_batch("raw", "batch1", [{"ts": "2026-12-21T14:00:00Z"}])
        self.assertTrue(key.startswith("raw/"))
        raw_bytes = s3.objects["loglens-logs-prod/" + key]
        decoded = json.loads(gzip.decompress(raw_bytes).decode("utf-8"))
        self.assertEqual(decoded["ts"], "2026-12-21T14:00:00Z")

        with self.assertRaises(BudgetExceededError):
            uploader.upload_batch("raw", "batch2", [{"msg": "x" * 1000}])

    def test_dynamodb_ttl(self) -> None:
        now = datetime(2026, 12, 21, 14, 30, tzinfo=timezone.utc)
        ttl = compute_dynamodb_ttl(now, retention_days=14)
        self.assertEqual(ttl, int((now + timedelta(days=14)).timestamp()))

    def test_end_to_end_batch_processing(self) -> None:
        now = datetime(2026, 12, 21, 14, 30, tzinfo=timezone.utc)
        s3 = FakeS3()
        uploader = BudgetedS3Uploader(s3, bucket="loglens-logs-prod")
        records = [
            {
                "ts": f"2026-12-21T14:29:{10 + i:02d}Z",
                "service": "auth",
                "level": "ERROR",
                "message": f"Token timeout for user=u{i} token=abc{i}",
                "error_code": "AUTH_TOKEN_TIMEOUT",
                "trace_id": f"tr_{i}",
                "meta": {},
            }
            for i in range(11)
        ] + [{"bad": "record"}]

        result = process_batch(records, [2, 3, 2, 3, 2, 3], now=now, uploader=uploader)
        self.assertEqual(result["valid_count"], 11)
        self.assertEqual(result["rejected_count"], 1)
        self.assertTrue(result["is_spike"])
        self.assertEqual(len(result["digests"]), 1)
        self.assertIn("AUTH_TOKEN_TIMEOUT", result["digests"][0])


    def test_digital_payment_logs_and_redaction(self) -> None:
        raw = "UPI failed for 4111-1111-1111-1234 upi_token=sec_99 payer=pay@example.com"
        cleaned = strip_secrets_and_pii(raw)
        self.assertNotIn("4111-1111-1111-1234", cleaned)
        self.assertNotIn("sec_99", cleaned)
        self.assertNotIn("pay@example.com", cleaned)
        self.assertIn("[CARD_REDACTED]", cleaned)
        self.assertEqual(map_taxonomy("PAYMENT_GATEWAY_TIMEOUT"), "timeout")
        self.assertEqual(map_taxonomy("PAYMENT_VAL_EXPIRED_CARD"), "validation")


if __name__ == "__main__":
    unittest.main()
