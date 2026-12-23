import { NextResponse } from "next/server";
import { getCurrentMerchant } from "@/lib/auth";
import { fetchMerchantLedgerFromS3 } from "@/lib/s3-ledger";

export async function GET() {
  try {
    const session = await getCurrentMerchant();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ledger = await fetchMerchantLedgerFromS3(session.merchantId);
    return NextResponse.json(
      { merchant: session, ...ledger },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch merchant ledger";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
