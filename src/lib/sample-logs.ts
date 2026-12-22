import type { CanonicalLogRecord } from "@/lib/pipeline-engine";

export const BASELINE_WINDOW_COUNTS = [3, 4, 3, 5, 4, 3]; // avg = 3.67 errors / 5m

export const SAMPLE_HEALTHY_LOGS: CanonicalLogRecord[] = [
  {
    ts: "2026-12-21T14:25:10Z",
    service: "gateway",
    level: "INFO",
    message: "Health check passed in 12ms",
    error_code: "OK",
    trace_id: "tr_1001",
    meta: { region: "us-east-1" },
  },
  {
    ts: "2026-12-21T14:26:02Z",
    service: "auth",
    level: "INFO",
    message: "JWT verified for user_id=4821",
    error_code: "OK",
    trace_id: "tr_1002",
    meta: { latency_ms: 19 },
  },
  {
    ts: "2026-12-21T14:27:44Z",
    service: "billing",
    level: "WARN",
    message: "Retry attempt 1 on invoice sync",
    error_code: "NET_RETRY",
    trace_id: "tr_1003",
    meta: { attempt: 1 },
  },
];

export const SAMPLE_SPIKE_LOGS: CanonicalLogRecord[] = Array.from(
  { length: 13 },
  (_, i) => ({
    ts: `2026-12-21T14:29:${String(10 + i * 3).padStart(2, "0")}Z`,
    service: "auth",
    level: i % 5 === 0 ? "FATAL" : "ERROR",
    message: `Token validation timed out after 3000ms for session=${9100 + i} token=eyJhbGciOiJIUzI1NiJ9.secret`,
    error_code: "AUTH_TOKEN_TIMEOUT",
    trace_id: `tr_spike_${2000 + i}`,
    meta: { upstream: "idp-cluster-a", timeout_ms: 3000 },
  })
);

export const SAMPLE_PAYMENT_HEALTHY_LOGS: CanonicalLogRecord[] = [
  {
    ts: "2026-12-22T10:25:12Z",
    service: "payments-checkout",
    level: "INFO",
    message: "UPI payment settled for order_id=88210 card_number=4111-1111-1111-1234",
    error_code: "OK",
    trace_id: "tr_pay_1001",
    meta: { rail: "UPI", currency: "INR", latency_ms: 42 },
  },
  {
    ts: "2026-12-22T10:26:05Z",
    service: "payments-checkout",
    level: "INFO",
    message: "Card authorization succeeded for merchant=m_442",
    error_code: "OK",
    trace_id: "tr_pay_1002",
    meta: { rail: "CARD", currency: "INR", latency_ms: 68 },
  },
  {
    ts: "2026-12-22T10:27:30Z",
    service: "payments-webhook",
    level: "WARN",
    message: "Webhook delivery retry 1 for txn_id=99012",
    error_code: "PAYMENT_NET_WEBHOOK_RETRY",
    trace_id: "tr_pay_1003",
    meta: { attempt: 1 },
  },
];

export const SAMPLE_PAYMENT_SPIKE_LOGS: CanonicalLogRecord[] = Array.from(
  { length: 13 },
  (_, i) => ({
    ts: `2026-12-22T10:29:${String(10 + i * 3).padStart(2, "0")}Z`,
    service: "payments-gateway",
    level: i % 4 === 0 ? "FATAL" : "ERROR",
    message: `Payment gateway settlement timed out after 5000ms for txn=${7000 + i} upi_token=upi_sec_${i} payer=user${i}@example.com`,
    error_code: "PAYMENT_GATEWAY_TIMEOUT",
    trace_id: `tr_pay_spike_${3000 + i}`,
    meta: { rail: "UPI", gateway: "psp-primary", timeout_ms: 5000 },
  })
);

