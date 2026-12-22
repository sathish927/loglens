# Backend (phase 6, separate folder /pipeline)

App services -> log shipper on EC2 -> S3 raw/ -> processor on EC2 -> DynamoDB -> SNS email digest

## Log schema
{ "ts": "ISO-8601 UTC", "service": "auth", "level": "DEBUG|INFO|WARN|ERROR|FATAL",
  "message": "string", "error_code": "AUTH_TOKEN_TIMEOUT", "trace_id": "string", "meta": {} }
Reject invalid records to S3 rejected/. Strip secrets and personal data before storing.

## Rules
- Taxonomy: map error_code prefix to category (auth, database, network, timeout, validation, unknown).
- Signature: hash of service + error_code + message with numbers and ids removed.
- Recurring: same signature 5 or more times in 10 minutes.
- Spike: errors in the last 5 minutes at least 3x the average of the previous six 5-minute windows,
  with at least 10 errors.
- Alert once per signature per 30 minutes. Digest: what, where, since when, count, sample, next check.

## Storage
S3 lifecycle rules expire objects by age; they do NOT cap size. To stay under 5 GB: gzip, keep only
selected records, expire after a set number of days, and have the uploader stop at a byte budget.
Keep old noncurrent versions off or expire them too. DynamoDB: TTL on events.

## Security and monitoring
EC2 instance role, no access keys in code, permissions limited to this bucket, table and topic.
S3 public access blocked. Heartbeat from the processor; alert if it stops.
(CloudWatch would help with this but is outside your listed services.) Set an AWS billing alert.
