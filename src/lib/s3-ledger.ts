import { gzipSync } from "node:zlib";
import {
  GetBucketLocationCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  buildLaymanAdvisory,
  classifyRecord,
  validateLogRecord,
  type CanonicalLogRecord,
  type ClassifiedLogRecord,
  type TaxonomyCategory,
} from "@/lib/pipeline-engine";

const DEFAULT_MAX_BUCKET_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB hard budget

export interface IngestInput {
  merchantId?: string;
  records: unknown[];
  previousSixWindows?: number[];
}

export interface MerchantTransactionEntry {
  id: string;
  ts: string;
  merchantId: string;
  orderId: string;
  amountInr: number;
  rail: string;
  status: "success" | "delayed" | "failed";
  errorCode: string;
  category: TaxonomyCategory;
  signature: string;
  sanitizedMessage: string;
  s3RawKey: string | null;
  report: {
    headline: string;
    whatHappened: string;
    guidance: string;
    doubleChargeRisk: string;
    privacyNote: string;
  };
}

function getS3Config() {
  const region = process.env.AWS_REGION || "ap-southeast-2";
  const bucket = process.env.LOGLENS_S3_BUCKET || "loglens-events89";
  const mode = (process.env.LOGLENS_MODE || "s3_only").toLowerCase();
  const maxBytes = Number(
    process.env.LOGLENS_S3_MAX_BYTES || DEFAULT_MAX_BUCKET_BYTES
  );
  return {
    region,
    bucket,
    mode,
    maxBytes: Number.isFinite(maxBytes) && maxBytes > 0 ? maxBytes : DEFAULT_MAX_BUCKET_BYTES,
  };
}

let cachedBucketRegion: string | null = null;

function createS3Client(region: string) {
  return new S3Client({
    region: cachedBucketRegion || region,
    followRegionRedirects: true,
  });
}

async function sendWithBucketRegion<T>(
  region: string,
  bucket: string,
  fn: (s3: S3Client) => Promise<T>
): Promise<T> {
  const s3 = createS3Client(region);
  try {
    return await fn(s3);
  } catch (err: unknown) {
    const errObj = err as {
      name?: string;
      message?: string;
      $metadata?: { httpStatusCode?: number; httpHeaders?: Record<string, string> };
    };
    const isRedirect =
      errObj?.$metadata?.httpStatusCode === 301 ||
      errObj?.name === "PermanentRedirect" ||
      (errObj?.message ?? "").includes("specified endpoint");

    if (!isRedirect) throw err;

    let resolvedRegion =
      errObj?.$metadata?.httpHeaders?.["x-amz-bucket-region"] || null;

    if (!resolvedRegion) {
      const loc = await s3.send(
        new GetBucketLocationCommand({ Bucket: bucket })
      );
      resolvedRegion = loc.LocationConstraint || "us-east-1";
    }

    cachedBucketRegion = resolvedRegion;
    const retryS3 = new S3Client({
      region: resolvedRegion,
      followRegionRedirects: true,
    });
    return await fn(retryS3);
  }
}

function formatUtcStamp(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const min = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${yyyy}/${mm}/${dd}/${hh}${min}${ss}`;
}

async function getBucketUsageBytes(
  s3: S3Client,
  bucket: string
): Promise<number> {
  let total = 0;
  let continuationToken: string | undefined;
  do {
    const resp = await s3.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: continuationToken,
      })
    );
    for (const obj of resp.Contents ?? []) {
      total += obj.Size ?? 0;
    }
    continuationToken = resp.IsTruncated ? resp.NextContinuationToken : undefined;
  } while (continuationToken);
  return total;
}

async function appendMerchantLedger(
  s3: S3Client,
  bucket: string,
  merchantId: string,
  newEntries: MerchantTransactionEntry[]
): Promise<void> {
  if (newEntries.length === 0) return;
  const key = `merchants/${merchantId}/transactions.json`;
  let existing: MerchantTransactionEntry[] = [];

  try {
    const obj = await s3.send(
      new GetObjectCommand({ Bucket: bucket, Key: key })
    );
    const bodyText = await obj.Body?.transformToString("utf-8");
    if (bodyText) {
      const parsed = JSON.parse(bodyText);
      if (Array.isArray(parsed)) {
        existing = parsed as MerchantTransactionEntry[];
      }
    }
  } catch {
    existing = [];
  }

  const combined = [...newEntries, ...existing].slice(0, 100);
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: JSON.stringify(combined),
      ContentType: "application/json",
    })
  );
}

export async function ingestRecordsToS3(input: IngestInput) {
  const { region, bucket, mode, maxBytes } = getS3Config();
  const s3 = createS3Client(region);
  const now = new Date();
  const nowIso = now.toISOString();
  const stamp = formatUtcStamp(now);
  const prevSix = input.previousSixWindows ?? [2, 3, 2, 3, 2, 3];

  const validRecords: Array<
    Omit<ClassifiedLogRecord, "sanitizedMessage"> & { message: string }
  > = [];
  const rejectedRecords: Array<{ raw: unknown; reason: string }> = [];
  const taxonomyCounts: Record<string, number> = {};

  for (const raw of input.records) {
    if (!validateLogRecord(raw)) {
      rejectedRecords.push({ raw, reason: "invalid_canonical_schema" });
      continue;
    }
    const classified = classifyRecord(raw as CanonicalLogRecord);
    const cleanRecord = {
      ...classified,
      message: classified.sanitizedMessage,
    };
    // Remove duplicate sanitizedMessage property when serializing to match Python output
    delete (cleanRecord as Partial<ClassifiedLogRecord>).sanitizedMessage;

    taxonomyCounts[cleanRecord.category] =
      (taxonomyCounts[cleanRecord.category] ?? 0) + 1;
    validRecords.push(cleanRecord);
  }

  // Enforce 5 GB S3 hard budget before uploading
  let currentBytes = await sendWithBucketRegion(region, bucket, (client) =>
    getBucketUsageBytes(client, bucket)
  );
  const activeS3 = createS3Client(region);
  let rawKey: string | null = null;
  let rejectedKey: string | null = null;

  if (validRecords.length > 0) {
    const jsonl = validRecords.map((r) => JSON.stringify(r)).join("\n") + "\n";
    const gz = gzipSync(Buffer.from(jsonl, "utf-8"));
    if (currentBytes + gz.length > maxBytes) {
      throw new Error(
        `S3 bucket ${bucket} would exceed ${maxBytes} bytes budget`
      );
    }
    rawKey = `raw/${stamp}.jsonl.gz`;
    await activeS3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: rawKey,
        Body: gz,
        ContentType: "application/gzip",
      })
    );
    currentBytes += gz.length;
  }

  if (rejectedRecords.length > 0) {
    const jsonl =
      rejectedRecords.map((r) => JSON.stringify(r)).join("\n") + "\n";
    const gz = gzipSync(Buffer.from(jsonl, "utf-8"));
    if (currentBytes + gz.length > maxBytes) {
      throw new Error(
        `S3 bucket ${bucket} would exceed ${maxBytes} bytes budget`
      );
    }
    rejectedKey = `rejected/${stamp}.jsonl.gz`;
    await activeS3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: rejectedKey,
        Body: gz,
        ContentType: "application/gzip",
      })
    );
  }

  const errorRecords = validRecords.filter(
    (r) => r.level === "ERROR" || r.level === "FATAL"
  );
  const baselineAvgRaw =
    prevSix.reduce((acc, n) => acc + n, 0) / Math.max(1, prevSix.length);
  const baselineAvg = Number(baselineAvgRaw.toFixed(1));
  const isSpike =
    errorRecords.length >= 10 &&
    baselineAvgRaw > 0 &&
    errorRecords.length >= baselineAvgRaw * 3;

  // Group errors by signature for recurrence & digest generation
  const grouped = new Map<string, typeof errorRecords>();
  for (const err of errorRecords) {
    const list = grouped.get(err.signature) ?? [];
    list.push(err);
    grouped.set(err.signature, list);
  }

  const digests: string[] = [];
  const alertKeys: string[] = [];
  let alertIdx = 0;

  for (const [, group] of grouped.entries()) {
    const recentTenMin = group.filter(
      (r) => now.getTime() - Date.parse(r.ts) <= 10 * 60 * 1000
    );
    const recurring = recentTenMin.length >= 5;
    if (isSpike || recurring) {
      const sample = group[0];
      const digestText = [
        `[LogLens Alert] ${sample.service} (${sample.category.toUpperCase()})`,
        `Error Code: ${sample.error_code}`,
        `Count: ${group.length} | Since: ${sample.ts}`,
        `Sample: ${sample.message}`,
        `Generated: ${nowIso}`,
      ].join("\n");
      digests.push(digestText);

      const alertKey = `alerts/${stamp}-${alertIdx}.txt`;
      await activeS3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: alertKey,
          Body: digestText,
          ContentType: "text/plain",
        })
      );
      alertKeys.push(alertKey);
      alertIdx += 1;
    }
  }

  // Write processor heartbeat to S3
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: "state/heartbeat.json",
      Body: JSON.stringify({ status: "ok", ts: nowIso }),
      ContentType: "application/json",
    })
  );

  // Build and persist per-merchant transaction ledgers
  const merchantEntries = new Map<string, MerchantTransactionEntry[]>();
  for (const clean of validRecords) {
    const meta = (clean.meta ?? {}) as Record<string, unknown>;
    const mid = String(meta.merchant_id ?? input.merchantId ?? "").trim();
    if (!mid) continue;

    const isOk =
      (clean.level === "INFO" || clean.level === "DEBUG") &&
      clean.error_code === "OK";
    const adv = buildLaymanAdvisory(
      clean.error_code,
      clean.category,
      isOk ? 0 : 1,
      isSpike
    );
    const status: "success" | "delayed" | "failed" = isOk
      ? "success"
      : clean.category === "timeout" || clean.category === "network"
        ? "delayed"
        : "failed";

    const list = merchantEntries.get(mid) ?? [];
    list.push({
      id: clean.trace_id,
      ts: clean.ts,
      merchantId: mid,
      orderId: String(meta.order_id ?? clean.trace_id),
      amountInr: Number(meta.amount_inr ?? 0),
      rail: String(meta.rail ?? "UPI"),
      status,
      errorCode: clean.error_code,
      category: clean.category,
      signature: clean.signature,
      sanitizedMessage: clean.message,
      s3RawKey: rawKey,
      report: {
        headline: adv.headline,
        whatHappened: adv.whatHappened,
        guidance: adv.guidance,
        doubleChargeRisk: adv.doubleChargeRisk,
        privacyNote:
          "All card numbers, UPI tokens, and emails were automatically removed before saving.",
      },
    });
    merchantEntries.set(mid, list);
  }

  for (const [mid, entries] of merchantEntries.entries()) {
    await appendMerchantLedger(activeS3, bucket, mid, entries);
  }

  const topErr = errorRecords[0] ?? null;
  const advisory = buildLaymanAdvisory(
    topErr ? topErr.error_code : "OK",
    topErr ? topErr.category : "unknown",
    errorRecords.length,
    isSpike
  );

  return {
    aws: {
      connected: true,
      mode,
      region,
      bucket,
      rawKey,
      rejectedKey,
      heartbeatKey: "state/heartbeat.json",
      alertKeys,
      capturedAt: nowIso,
    },
    laymanReport: {
      headline: advisory.headline,
      whatHappened: advisory.whatHappened,
      guidance: advisory.guidance,
      doubleChargeRisk: advisory.doubleChargeRisk,
      affectedSummary: advisory.affectedSummary,
      privacyNote:
        "All card numbers, UPI tokens, and emails were automatically removed before saving.",
    },
    metrics: {
      validCount: validRecords.length,
      rejectedCount: rejectedRecords.length,
      errorCount: errorRecords.length,
      isSpike,
      baselineAvg,
      spikePercent:
        baselineAvg > 0
          ? Math.round(
              ((errorRecords.length - baselineAvg) / baselineAvg) * 100
            )
          : 0,
      taxonomyCounts,
    },
    digests,
    sanitizedPreview: validRecords.slice(-8),
  };
}

export async function fetchMerchantLedgerFromS3(merchantId: string) {
  const { region, bucket } = getS3Config();
  const mid = merchantId.trim();
  const key = `merchants/${mid}/transactions.json`;

  if (!mid) {
    return {
      bucket,
      region,
      ledgerKey: key,
      transactions: [] as MerchantTransactionEntry[],
    };
  }

  let transactions: MerchantTransactionEntry[] = [];

  try {
    const obj = await sendWithBucketRegion(region, bucket, (client) =>
      client.send(new GetObjectCommand({ Bucket: bucket, Key: key }))
    );
    const bodyText = await obj.Body?.transformToString("utf-8");
    if (bodyText) {
      const parsed = JSON.parse(bodyText);
      if (Array.isArray(parsed)) {
        transactions = parsed as MerchantTransactionEntry[];
      }
    }
  } catch {
    transactions = [];
  }

  return {
    bucket,
    region,
    ledgerKey: key,
    transactions,
  };
}
