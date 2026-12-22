import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { MERCHANTS } from "@/lib/auth";

export async function GET() {
  const demoMerchants = MERCHANTS.map((m) => ({
    id: m.merchantId,
    name: m.businessName,
    category: m.category,
    source: "demo" as const,
  }));

  try {
    const client = await clerkClient();
    const { data: users } = await client.users.getUserList({ limit: 50 });

    const clerkMerchants = users.map((u) => {
      const metaId =
        typeof u.publicMetadata?.merchantId === "string"
          ? u.publicMetadata.merchantId
          : null;
      const name =
        [u.firstName, u.lastName].filter(Boolean).join(" ").trim() ||
        u.emailAddresses?.[0]?.emailAddress ||
        u.id;
      return {
        id: metaId || u.id,
        name,
        category: u.emailAddresses?.[0]?.emailAddress || "Clerk Merchant",
        source: "clerk" as const,
      };
    });

    const seen = new Set<string>();
    const combined = [...clerkMerchants, ...demoMerchants].filter((m) => {
      if (seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });

    return NextResponse.json({ merchants: combined }, { status: 200 });
  } catch {
    return NextResponse.json({ merchants: demoMerchants }, { status: 200 });
  }
}
