export type LogLevel = "DEBUG" | "INFO" | "WARN" | "ERROR" | "FATAL";

export type TaxonomyCategory =
  | "auth"
  | "database"
  | "network"
  | "timeout"
  | "validation"
  | "unknown";

export interface CanonicalLogRecord {
  ts: string;
  service: string;
  level: LogLevel;
  message: string;
  error_code: string;
  trace_id: string;
  meta: Record<string, unknown>;
}

export interface ClassifiedLogRecord extends CanonicalLogRecord {
  category: TaxonomyCategory;
  signature: string;
  sanitizedMessage: string;
}

export interface LaymanAdvisory {
  headline: string;
  whatHappened: string;
  guidance: string;
  doubleChargeRisk: string;
  affectedSummary: string;
}

export function buildLaymanAdvisory(
  errorCode: string,
  category: TaxonomyCategory,
  count: number,
  isSpike: boolean
): LaymanAdvisory {
  const upper = errorCode.toUpperCase();
  if (count === 0 || upper === "OK" || upper === "NONE") {
    return {
      headline: "All payments are going through smoothly",
      whatHappened:
        "Transactions are settling normally with no delays or failed confirmations.",
      guidance: "No action needed. Normal checkout operations can continue.",
      doubleChargeRisk: "None",
      affectedSummary: "0 affected transactions",
    };
  }
  if (upper.includes("TIMEOUT") || category === "timeout") {
    return {
      headline: "Payment confirmations are delayed",
      whatHappened:
        "The payment network is taking longer than usual to confirm transactions, even though money may already be on hold.",
      guidance:
        "Ask customers to wait 5 minutes before trying again. Do not ask them to pay twice — pending payments will settle automatically.",
      doubleChargeRisk: isSpike ? "High if retried immediately" : "Moderate",
      affectedSummary: `${count} delayed payment attempts in the last 5 minutes`,
    };
  }
  if (category === "network") {
    return {
      headline: "Payment receipts are arriving late",
      whatHappened:
        "Unstable network connections are delaying confirmation messages between the bank and the merchant.",
      guidance:
        "Verify the customer's bank SMS before retrying a payment. Pending receipts will sync automatically once the connection stabilizes.",
      doubleChargeRisk: "Moderate",
      affectedSummary: `${count} delayed receipt confirmations`,
    };
  }
  if (category === "validation") {
    return {
      headline: "Card or account details could not be verified",
      whatHappened:
        "Several transactions were declined due to expired cards or mismatched verification details.",
      guidance:
        "Ask customers to check their card expiry date or switch to another payment method like UPI.",
      doubleChargeRisk: "Low (declined before debit)",
      affectedSummary: `${count} declined payment attempts`,
    };
  }
  return {
    headline: "Unusual payment errors detected",
    whatHappened:
      "The payment service reported repeated failures that require technical review.",
    guidance:
      "Pause automated retries and check the status again in 5 minutes.",
    doubleChargeRisk: "Moderate",
    affectedSummary: `${count} affected payment attempts`,
  };
}

export interface SpikeDiagnosis {
  isSpike: boolean;
  isRecurring: boolean;
  baselineAvg: number;
  currentWindowErrors: number;
  spikePercent: number;
  topSignature: string;
  topService: string;
  topErrorCode: string;
  category: TaxonomyCategory;
  count: number;
  sinceWhen: string;
  sampleMessage: string;
  nextCheck: string;
  alertEmitted: boolean;
}

const VALID_LEVELS = new Set<LogLevel>([
  "DEBUG",
  "INFO",
  "WARN",
  "ERROR",
  "FATAL",
]);

const TAXONOMY_PREFIXES: Array<[string, TaxonomyCategory]> = [
  ["AUTH_", "auth"],
  ["DB_", "database"],
  ["SQL_", "database"],
  ["NET_", "network"],
  ["CONN_", "network"],
  ["TIMEOUT_", "timeout"],
  ["GATEWAY_TIMEOUT", "timeout"],
  ["VAL_", "validation"],
  ["SCHEMA_", "validation"],
];

export function validateLogRecord(raw: unknown): raw is CanonicalLogRecord {
  if (!raw || typeof raw !== "object") return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.ts === "string" &&
    !Number.isNaN(Date.parse(r.ts)) &&
    typeof r.service === "string" &&
    r.service.length > 0 &&
    typeof r.level === "string" &&
    VALID_LEVELS.has(r.level as LogLevel) &&
    typeof r.message === "string" &&
    typeof r.error_code === "string" &&
    typeof r.trace_id === "string" &&
    typeof r.meta === "object" &&
    r.meta !== null
  );
}

export function stripSecretsAndPii(text: string): string {
  return text
    .replace(/(bearer\s+)[a-zA-Z0-9._-]+/gi, "$1[REDACTED]")
    .replace(
      /(token|password|secret|api_key|cvv|card_number|upi_token)=([^\s&]+)/gi,
      "$1=[REDACTED]"
    )
    .replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{1,7}\b/g, "[CARD_REDACTED]")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[EMAIL]");
}

export function mapTaxonomy(errorCode: string): TaxonomyCategory {
  const upper = errorCode.toUpperCase();
  const normalized = upper.replace(/^PAYMENT_/, "");
  for (const [prefix, cat] of TAXONOMY_PREFIXES) {
    if (upper.startsWith(prefix) || normalized.startsWith(prefix)) return cat;
  }
  if (upper.includes("TIMEOUT")) return "timeout";
  return "unknown";
}

export function normalizeMessageForSignature(message: string): string {
  return stripSecretsAndPii(message)
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "<UUID>")
    .replace(/\d+/g, "<N>")
    .trim()
    .toLowerCase();
}

export function computeSignature(
  service: string,
  errorCode: string,
  message: string
): string {
  const normalized = `${service.toLowerCase()}|${errorCode.toUpperCase()}|${normalizeMessageForSignature(
    message
  )}`;
  // Deterministic FNV-1a 32-bit hash for browser & worker parity
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `sig_${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function classifyRecord(record: CanonicalLogRecord): ClassifiedLogRecord {
  const sanitizedMessage = stripSecretsAndPii(record.message);
  return {
    ...record,
    sanitizedMessage,
    category: mapTaxonomy(record.error_code),
    signature: computeSignature(
      record.service,
      record.error_code,
      sanitizedMessage
    ),
  };
}

export function evaluateDiagnostics(
  records: ClassifiedLogRecord[],
  windowCounts: number[],
  nowMs: number,
  alertCooldowns: Map<string, number> = new Map()
): SpikeDiagnosis {
  // Previous 6 five-minute windows + current 5-minute window
  const prevSix = windowCounts.slice(0, 6);
  const baselineAvg =
    prevSix.reduce((acc, v) => acc + v, 0) / Math.max(1, prevSix.length);
  const currentWindowErrors = windowCounts[6] ?? 0;

  const isSpike =
    currentWindowErrors >= 10 &&
    baselineAvg > 0 &&
    currentWindowErrors >= baselineAvg * 3;

  const spikePercent =
    baselineAvg > 0
      ? Math.round(((currentWindowErrors - baselineAvg) / baselineAvg) * 100)
      : 0;

  const errorRecords = records.filter(
    (r) => r.level === "ERROR" || r.level === "FATAL"
  );

  const bySignature = new Map<string, ClassifiedLogRecord[]>();
  for (const rec of errorRecords) {
    const list = bySignature.get(rec.signature) ?? [];
    list.push(rec);
    bySignature.set(rec.signature, list);
  }

  let topSignature = "";
  let topGroup: ClassifiedLogRecord[] = [];
  for (const [sig, group] of bySignature.entries()) {
    if (group.length > topGroup.length) {
      topSignature = sig;
      topGroup = group;
    }
  }

  const recentTenMin = topGroup.filter(
    (r) => nowMs - Date.parse(r.ts) <= 10 * 60 * 1000
  );
  const isRecurring = recentTenMin.length >= 5;

  const lastAlert = alertCooldowns.get(topSignature) ?? 0;
  const alertEmitted =
    (isSpike || isRecurring) && nowMs - lastAlert >= 30 * 60 * 1000;

  const sample = topGroup[0];
  return {
    isSpike,
    isRecurring,
    baselineAvg: Number(baselineAvg.toFixed(1)),
    currentWindowErrors,
    spikePercent,
    topSignature: topSignature || "none",
    topService: sample?.service ?? "none",
    topErrorCode: sample?.error_code ?? "NONE",
    category: sample?.category ?? "unknown",
    count: topGroup.length,
    sinceWhen: sample?.ts ?? new Date(nowMs).toISOString(),
    sampleMessage: sample?.sanitizedMessage ?? "No active errors",
    nextCheck: new Date(nowMs + 5 * 60 * 1000).toISOString(),
    alertEmitted,
  };
}
