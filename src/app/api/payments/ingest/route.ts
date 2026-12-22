import { NextResponse } from "next/server";
import { spawn } from "node:child_process";
import path from "node:path";
import { getCurrentMerchant } from "@/lib/auth";

interface IngestRequestBody {
  outcome?: "success" | "delayed" | "network_drop" | "card_declined";
  rail?: "UPI" | "CARD" | "NETBANKING";
  amountInr?: number;
  orderId?: string;
}

function buildSimulatedRecords(
  body: IngestRequestBody,
  merchantId: string
) {
  const outcome = body.outcome ?? "success";
  const rail = body.rail ?? "UPI";
  const amountInr = body.amountInr ?? 480;
  const orderId =
    body.orderId?.trim() ||
    `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();

  if (outcome === "success") {
    return [
      {
        ts: now,
        service: "payments-checkout",
        level: "INFO",
        message: `${rail} payment settled for ${orderId} card_number=4111-1111-1111-1234`,
        error_code: "OK",
        trace_id: `tr_${Date.now()}`,
        meta: {
          merchant_id: merchantId,
          order_id: orderId,
          amount_inr: amountInr,
          rail,
        },
      },
    ];
  }

  const errorMap = {
    delayed: {
      code: "PAYMENT_GATEWAY_TIMEOUT",
      msg: `${rail} gateway confirmation timed out after 5000ms for ${orderId} upi_token=sec_live_991`,
    },
    network_drop: {
      code: "PAYMENT_NET_WEBHOOK_FAIL",
      msg: `${rail} receipt webhook dropped on weak mobile link for ${orderId} payer=customer@example.com`,
    },
    card_declined: {
      code: "PAYMENT_VAL_EXPIRED_CARD",
      msg: `${rail} verification failed for ${orderId} card_number=4111-1111-1111-1234`,
    },
  } as const;

  const chosen = errorMap[outcome];
  return [
    {
      ts: now,
      service: "payments-gateway",
      level: "ERROR",
      message: chosen.msg,
      error_code: chosen.code,
      trace_id: `tr_${Date.now()}`,
      meta: {
        merchant_id: merchantId,
        order_id: orderId,
        amount_inr: amountInr,
        rail,
      },
    },
  ];
}

function runPythonIngest(payload: unknown): Promise<string> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(
      process.cwd(),
      "pipeline",
      "loglens_pipeline",
      "cli_ingest.py"
    );
    const pythonBin = process.platform === "win32" ? "python" : "python3";
    const child = spawn(pythonBin, [scriptPath], {
      cwd: process.cwd(),
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (err) => reject(err));
    child.on("close", (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(stderr || `Python exited with code ${code}`));
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentMerchant();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in as a merchant first." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as IngestRequestBody;
    const records = buildSimulatedRecords(body, session.merchantId);

    const rawOutput = await runPythonIngest({
      merchant_id: session.merchantId,
      records,
      previous_six_windows: [2, 3, 2, 3, 2, 3],
    });

    const parsed = JSON.parse(rawOutput);
    return NextResponse.json(parsed, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Pipeline ingest failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
