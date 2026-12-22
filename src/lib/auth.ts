import { auth, currentUser } from "@clerk/nextjs/server";

export interface MerchantAccount {
  merchantId: string;
  businessName: string;
  category: string;
}

export interface MerchantSession {
  merchantId: string;
  businessName: string;
  category: string;
}

export const MERCHANTS: MerchantAccount[] = [
  {
    merchantId: "m_kirana_01",
    businessName: "Lakshmi Kirana Store",
    category: "Retail & Groceries",
  },
  {
    merchantId: "m_clinic_02",
    businessName: "CityCare Clinic",
    category: "Healthcare Billing",
  },
];

export async function getCurrentMerchant(): Promise<MerchantSession | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const user = await currentUser();
  const metaMerchantId =
    typeof user?.publicMetadata?.merchantId === "string"
      ? user.publicMetadata.merchantId
      : null;

  const businessName =
    user?.fullName ||
    user?.firstName ||
    user?.emailAddresses?.[0]?.emailAddress ||
    "Merchant Store";

  return {
    merchantId: metaMerchantId || userId,
    businessName,
    category: "Verified Merchant",
  };
}
