"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignOutButton, UserButton } from "@clerk/nextjs";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cloud,
  Download,
  Loader2,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LogLensMark } from "@/components/layout/Navbar";

interface MerchantTransaction {
  id: string;
  ts: string;
  merchantId: string;
  orderId: string;
  amountInr: number;
  rail: string;
  status: "success" | "delayed" | "failed";
  errorCode: string;
  category: string;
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

interface MerchantInfo {
  merchantId: string;
  businessName: string;
  category: string;
}

export default function MerchantPortalPage() {
  const router = useRouter();
  const [merchant, setMerchant] = useState<MerchantInfo | null>(null);
  const [bucket, setBucket] = useState<string>("loglens-events89");
  const [transactions, setTransactions] = useState<MerchantTransaction[]>([]);
  const [selectedTx, setSelectedTx] = useState<MerchantTransaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState<string | null>(null);
  const [showTech, setShowTech] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const latestIdRef = React.useRef<string | null>(null);

  const loadTransactions = useCallback(async () => {
    try {
      const res = await fetch("/api/merchant/transactions", {
        cache: "no-store",
      });
      if (res.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      const data = await res.json();
      setMerchant(data.merchant);
      setBucket(data.bucket || "loglens-events89");
      const list = (data.transactions || []) as MerchantTransaction[];
      setTransactions(list);
      setLastSyncedAt(new Date().toLocaleTimeString());

      const newestId = list[0]?.id ?? null;
      const hadNewArrival =
        newestId !== null &&
        latestIdRef.current !== null &&
        newestId !== latestIdRef.current;
      latestIdRef.current = newestId;

      if (list.length > 0) {
        setSelectedTx((prev) =>
          hadNewArrival || !prev || !list.some((t) => t.id === prev.id)
            ? list[0]
            : prev
        );
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadTransactions();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadTransactions();
      }
    }, 2000);
    return () => window.clearInterval(interval);
  }, [loadTransactions]);

  const simulatePayment = async (
    outcome: "success" | "delayed" | "network_drop" | "card_declined",
    rail: "UPI" | "CARD",
    amountInr: number
  ) => {
    setSimulating(outcome);
    try {
      const res = await fetch("/api/payments/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, rail, amountInr }),
      });
      if (res.ok) {
        setSelectedTx(null);
        await loadTransactions();
      }
    } finally {
      setSimulating(null);
    }
  };

  const downloadFullReport = () => {
    if (!merchant) return;
    const lines = [
      `LOGLENS MERCHANT PAYMENT REPORT`,
      `Store: ${merchant.businessName} (${merchant.merchantId})`,
      `Total Transactions: ${transactions.length}`,
      `Privacy: All card numbers, UPI tokens, and emails are stripped before storage.`,
      ``,
      ...transactions.map(
        (t) =>
          `[${t.status.toUpperCase()}] ${t.orderId} | INR ${t.amountInr} (${t.rail}) | ${t.report.headline} — ${t.report.guidance}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${merchant.merchantId}-payment-report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const successCount = transactions.filter((t) => t.status === "success").length;
  const attentionCount = transactions.length - successCount;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-abyss text-cream">
        <Loader2 className="h-6 w-6 animate-spin text-blush" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-abyss px-4 py-8 text-cream sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-32 -top-32 h-[520px] w-[520px] rounded-full bg-crimson/25 blur-[140px]" />
        <div className="absolute -left-32 bottom-0 h-[480px] w-[480px] rounded-full bg-wine/45 blur-[140px]" />
      </div>

      <div className="mx-auto max-w-[1200px]">
        {/* Header */}
        <header className="glass-panel mb-8 flex flex-wrap items-center justify-between gap-4 rounded-full px-5 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 text-cream">
              <LogLensMark className="text-blush" />
              <span className="text-base font-bold tracking-tight">LogLens</span>
            </Link>
            {merchant ? (
              <Badge variant="blush" className="hidden sm:inline-flex">
                <Store className="h-3.5 w-3.5" />
                {merchant.businessName}
              </Badge>
            ) : null}
            {lastSyncedAt ? (
              <Badge variant="healthy" className="hidden md:inline-flex">
                <span className="mr-1.5 h-2 w-2 animate-pulse rounded-full bg-healthy" />
                Live Sync {lastSyncedAt}
              </Badge>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={downloadFullReport}>
              <Download className="h-3.5 w-3.5" />
              Download Report
            </Button>
            <SignOutButton redirectUrl="/login">
              <Button variant="ghost" size="sm">
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </SignOutButton>
            <UserButton />
          </div>
        </header>

        {/* Merchant Summary + Checkout Simulator */}
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-surface rounded-[28px] p-6 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blush">
              Store Health Overview
            </p>
            <h1 className="mt-1 text-2xl font-bold text-cream">
              {merchant?.businessName}
            </h1>
            <p className="mt-1 text-xs text-cream/70">
              Merchant ID:{" "}
              <code className="rounded bg-abyss/80 px-1.5 py-0.5 text-blush">
                {merchant?.merchantId}
              </code>{" "}
              &middot; Saved in{" "}
              <span className="text-blush">s3://{bucket}</span>
            </p>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-abyss/60 p-3.5">
                <p className="text-[11px] text-cream/65">Total</p>
                <p className="mt-1 text-2xl font-bold text-cream">
                  {transactions.length}
                </p>
              </div>
              <div className="rounded-2xl bg-abyss/60 p-3.5">
                <p className="text-[11px] text-cream/65">Successful</p>
                <p className="mt-1 text-2xl font-bold text-healthy">
                  {successCount}
                </p>
              </div>
              <div className="rounded-2xl bg-abyss/60 p-3.5">
                <p className="text-[11px] text-cream/65">Needs Attention</p>
                <p className="mt-1 text-2xl font-bold text-coral">
                  {attentionCount}
                </p>
              </div>
            </div>
          </div>

          {/* Realistic Customer Checkout Simulator */}
          <div className="glass-surface rounded-[28px] p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blush">
                  Simulate Customer Checkout
                </p>
                <p className="mt-1 text-sm text-cream/80">
                  Send a realistic payment through AWS S3 and click it below to
                  read its plain-language report.
                </p>
              </div>
              <Badge variant="healthy">
                <Cloud className="h-3.5 w-3.5" />
                Live AWS S3
              </Badge>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Button
                variant="secondary"
                className="h-auto flex-col items-start gap-1 rounded-2xl p-3.5 text-left"
                disabled={Boolean(simulating)}
                onClick={() => simulatePayment("success", "UPI", 340)}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-healthy">
                  <PlusCircle className="h-3.5 w-3.5" />
                  {simulating === "success" ? "Sending..." : "Paid UPI"}
                </span>
                <span className="text-[11px] text-cream/65">INR 340</span>
              </Button>

              <Button
                variant="secondary"
                className="h-auto flex-col items-start gap-1 rounded-2xl p-3.5 text-left"
                disabled={Boolean(simulating)}
                onClick={() => simulatePayment("delayed", "UPI", 620)}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-coral">
                  <Clock className="h-3.5 w-3.5" />
                  {simulating === "delayed" ? "Sending..." : "Delayed UPI"}
                </span>
                <span className="text-[11px] text-cream/65">INR 620</span>
              </Button>

              <Button
                variant="secondary"
                className="h-auto flex-col items-start gap-1 rounded-2xl p-3.5 text-left"
                disabled={Boolean(simulating)}
                onClick={() => simulatePayment("network_drop", "UPI", 210)}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-coral">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {simulating === "network_drop" ? "Sending..." : "Receipt Drop"}
                </span>
                <span className="text-[11px] text-cream/65">INR 210</span>
              </Button>

              <Button
                variant="secondary"
                className="h-auto flex-col items-start gap-1 rounded-2xl p-3.5 text-left"
                disabled={Boolean(simulating)}
                onClick={() => simulatePayment("card_declined", "CARD", 1250)}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-blush">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {simulating === "card_declined"
                    ? "Sending..."
                    : "Card Declined"}
                </span>
                <span className="text-[11px] text-cream/65">INR 1,250</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Main Workspace: Left Transaction List, Right Plain-Language Report */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Transaction List */}
          <div className="glass-surface rounded-[28px] p-6 lg:col-span-5">
            <h2 className="text-base font-bold text-cream">
              Payment Transactions ({transactions.length})
            </h2>
            <p className="mt-1 text-xs text-cream/65">
              Click any payment to see what happened and what to do.
            </p>

            <div className="mt-4 max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
              {transactions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-blush/20 p-8 text-center text-xs text-cream/70">
                  No transactions yet for {merchant?.businessName}. Use the
                  buttons above to simulate a customer payment.
                </div>
              ) : (
                transactions.map((tx) => {
                  const isSelected = selectedTx?.id === tx.id;
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => {
                        setSelectedTx(tx);
                        setShowTech(false);
                      }}
                      className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                        isSelected
                          ? "border-blush bg-blush/15"
                          : "border-blush/15 bg-abyss/55 hover:border-blush/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-cream">
                          {tx.orderId}
                        </span>
                        <Badge
                          variant={
                            tx.status === "success" ? "healthy" : "coral"
                          }
                        >
                          {tx.status === "success"
                            ? "Success"
                            : tx.status === "delayed"
                            ? "Delayed"
                            : "Failed"}
                        </Badge>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-cream/70">
                        <span>
                          INR {tx.amountInr} &middot; {tx.rail}
                        </span>
                        <span>{new Date(tx.ts).toLocaleTimeString()}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Click-to-Inspect Layman Report */}
          <div className="glass-panel rounded-[28px] p-6 sm:p-8 lg:col-span-7">
            <AnimatePresence mode="wait">
              {selectedTx ? (
                <motion.div
                  key={selectedTx.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blush/15 pb-4">
                    <div>
                      <Badge
                        variant={
                          selectedTx.status === "success" ? "healthy" : "coral"
                        }
                      >
                        {selectedTx.status === "success" ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        {selectedTx.orderId} &middot; INR {selectedTx.amountInr}{" "}
                        ({selectedTx.rail})
                      </Badge>
                      <h2 className="mt-3 text-2xl font-bold text-cream">
                        {selectedTx.report.headline}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    <div className="glass-surface rounded-2xl p-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-blush">
                        What Happened
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-cream/90">
                        {selectedTx.report.whatHappened}
                      </p>
                    </div>

                    <div
                      className={`glass-surface rounded-2xl p-5 ${
                        selectedTx.status === "success"
                          ? "border-healthy/30 bg-healthy/10"
                          : "border-coral/35 bg-coral/10"
                      }`}
                    >
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blush">
                        <Sparkles className="h-3.5 w-3.5" />
                        What To Do
                      </p>
                      <p className="mt-2 text-sm font-medium leading-relaxed text-cream">
                        {selectedTx.report.guidance}
                      </p>
                      <p className="mt-2 text-xs text-cream/75">
                        Double-charge risk:{" "}
                        <span className="font-semibold text-blush">
                          {selectedTx.report.doubleChargeRisk}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-2xl border border-healthy/25 bg-healthy/10 px-4 py-3 text-xs text-healthy">
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      <span>{selectedTx.report.privacyNote}</span>
                    </div>

                    {/* Optional Technical Details */}
                    <div className="border-t border-blush/15 pt-3">
                      <button
                        type="button"
                        onClick={() => setShowTech((v) => !v)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-cream/65 hover:text-blush"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${
                            showTech ? "rotate-180" : ""
                          }`}
                        />
                        <span>
                          {showTech
                            ? "Hide Technical Log Details"
                            : "Show Technical Log Details"}
                        </span>
                      </button>

                      {showTech ? (
                        <div className="mt-3 space-y-1.5 rounded-2xl bg-abyss/75 p-4 font-mono text-[11px] text-cream/75">
                          <p>error_code: {selectedTx.errorCode}</p>
                          <p>category: {selectedTx.category}</p>
                          <p>signature: {selectedTx.signature}</p>
                          {selectedTx.s3RawKey ? (
                            <p>
                              aws_s3: s3://{bucket}/{selectedTx.s3RawKey}
                            </p>
                          ) : null}
                          <p>sanitized: {selectedTx.sanitizedMessage}</p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="py-16 text-center text-sm text-cream/70">
                  Select a transaction on the left to view its plain-language
                  report.
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
