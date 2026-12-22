import { NextResponse } from "next/server";
import { spawn } from "node:child_process";
import path from "node:path";
import { getCurrentMerchant } from "@/lib/auth";

function fetchMerchantFromS3(merchantId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(
      process.cwd(),
      "pipeline",
      "loglens_pipeline",
      "cli_fetch_merchant.py"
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

    child.stdin.write(JSON.stringify({ merchant_id: merchantId }));
    child.stdin.end();
  });
}

export async function GET() {
  try {
    const session = await getCurrentMerchant();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const raw = await fetchMerchantFromS3(session.merchantId);
    const parsed = JSON.parse(raw);
    return NextResponse.json(
      { merchant: session, ...parsed },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch merchant ledger";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
