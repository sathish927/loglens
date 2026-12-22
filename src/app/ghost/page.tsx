"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Ghost,
  Loader2,
  Radio,
  RefreshCw,
  Store,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface GhostMerchant {
  id: string;
  name: string;
  category: string;
  source?: "clerk" | "demo";
}

const DEFAULT_MERCHANTS: GhostMerchant[] = [
  {
    id: "m_kirana_01",
    name: "Lakshmi Kirana Store",
    category: "Retail & Groceries",
    source: "demo",
  },
  {
    id: "m_clinic_02",
    name: "CityCare Clinic",
    category: "Healthcare Billing",
    source: "demo",
  },
];

interface DispatchedEvent {
  orderId: string;
  merchantName: string;
  outcome: string;
  amountInr: number;
  rail: string;
  s3RawKey: string | null;
  at: string;
}

export default function GhostTriggerPage() {
  const [merchants, setMerchants] =
    useState<GhostMerchant[]>(DEFAULT_MERCHANTS);
  const [merchantId, setMerchantId] = useState("m_kirana_01");
  const [rail, setRail] = useState<"UPI" | "CARD" | "NETBANKING">("UPI");
  const [amountInr, setAmountInr] = useState(450);
  const [sending, setSending] = useState<string | null>(null);
  const [loadingMerchants, setLoadingMerchants] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<DispatchedEvent[]>([]);

  const loadMerchants = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingMerchants(true);
    try {
      const res = await fetch("/api/ghost/merchants", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const list = (data.merchants || []) as GhostMerchant[];
        if (list.length > 0) {
          setMerchants(list);
          setMerchantId((prev) =>
            list.some((m) => m.id === prev) ? prev : list[0].id
          );
        }
      }
    } finally {
      if (showSpinner) setLoadingMerchants(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/ghost/merchants", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.merchants?.length) return;
        const list = data.merchants as GhostMerchant[];
        setMerchants(list);
        setMerchantId((prev) =>
          list.some((m) => m.id === prev) ? prev : list[0].id
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const triggerPayment = async (
    outcome: "success" | "delayed" | "network_drop" | "card_declined"
  ) => {
    setSending(outcome);
    setError(null);
    try {
      const res = await fetch("/api/ghost/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ merchantId, outcome, rail, amountInr }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to dispatch payment");
      }
      setHistory((prev) => [
        {
          orderId: data.orderId,
          merchantName: data.merchantName,
          outcome,
          amountInr,
          rail,
          s3RawKey: data.aws?.rawKey ?? null,
          at: new Date().toLocaleTimeString(),
        },
        ...prev.slice(0, 9),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispatch failed");
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-abyss px-4 py-10 text-cream sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-32 -top-32 h-[520px] w-[520px] rounded-full bg-crimson/25 blur-[140px]" />
        <div className="absolute -left-32 bottom-0 h-[480px] w-[480px] rounded-full bg-wine/45 blur-[140px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mx-auto max-w-3xl space-y-6"
      >
        <div className="glass-panel rounded-[28px] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge variant="blush">
              <Ghost className="h-3.5 w-3.5" />
              Unlisted Operator Console
            </Badge>
            <Badge variant="healthy">
              <Radio className="h-3.5 w-3.5" />
              Live AWS S3 Stream
            </Badge>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-cream sm:text-3xl">
            Trigger Real-Time Customer Payments
          </h1>
          <p className="mt-1.5 text-sm text-cream/75">
            Select a merchant and send a live payment event. It writes to AWS S3
            and appears automatically on the merchant&apos;s open portal.
          </p>

          {/* Select Merchant */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blush">
                1. Target Merchant (Signed-Up Users &amp; Demo Stores)
              </p>
              <button
                type="button"
                onClick={() => loadMerchants(true)}
                disabled={loadingMerchants}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-blush/85 hover:text-blush"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingMerchants ? "animate-spin" : ""}`}
                />
                Refresh Users
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {merchants.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMerchantId(m.id)}
                  className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                    merchantId === m.id
                      ? "border-blush bg-blush/15"
                      : "border-blush/15 bg-abyss/60 hover:border-blush/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-bold text-cream">
                      <Store className="h-4 w-4 text-blush" />
                      {m.name}
                    </p>
                    {m.source === "clerk" ? (
                      <Badge variant="healthy">Signed Up</Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-xs text-cream/65">
                    {m.category} &middot; {m.id}
                  </p>
                </button>
              ))}
            </div>
            <input
              type="text"
              value={merchantId}
              onChange={(e) => setMerchantId(e.target.value)}
              placeholder="Or paste any Clerk user_... Merchant ID"
              className="mt-3 w-full rounded-xl border border-blush/25 bg-abyss/80 px-3.5 py-2 font-mono text-xs text-cream focus:outline-none focus:ring-2 focus:ring-blush"
            />
          </div>

          {/* Payment Rail & Amount */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blush">
                2. Payment Rail
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(["UPI", "CARD", "NETBANKING"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRail(r)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      rail === r
                        ? "border-blush bg-blush text-abyss"
                        : "border-blush/20 bg-abyss/60 text-cream/80"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="ghostAmount"
                className="mb-2 block text-xs font-semibold uppercase tracking-wider text-blush"
              >
                3. Amount (INR)
              </label>
              <input
                id="ghostAmount"
                type="number"
                min={1}
                value={amountInr}
                onChange={(e) => setAmountInr(Number(e.target.value) || 100)}
                className="w-full rounded-xl border border-blush/25 bg-abyss/80 px-3.5 py-2 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-blush"
              />
            </div>
          </div>

          {/* Trigger Buttons */}
          <div className="mt-6">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-blush">
              4. Dispatch Customer Payment
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Button
                variant="secondary"
                disabled={Boolean(sending)}
                onClick={() => triggerPayment("success")}
                className="h-auto flex-col gap-1 rounded-2xl py-3"
              >
                {sending === "success" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-healthy" />
                )}
                <span className="text-xs font-bold">Paid Success</span>
              </Button>

              <Button
                variant="secondary"
                disabled={Boolean(sending)}
                onClick={() => triggerPayment("delayed")}
                className="h-auto flex-col gap-1 rounded-2xl py-3"
              >
                {sending === "delayed" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Clock className="h-4 w-4 text-coral" />
                )}
                <span className="text-xs font-bold">UPI Delay</span>
              </Button>

              <Button
                variant="secondary"
                disabled={Boolean(sending)}
                onClick={() => triggerPayment("network_drop")}
                className="h-auto flex-col gap-1 rounded-2xl py-3"
              >
                {sending === "network_drop" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-coral" />
                )}
                <span className="text-xs font-bold">Receipt Drop</span>
              </Button>

              <Button
                variant="secondary"
                disabled={Boolean(sending)}
                onClick={() => triggerPayment("card_declined")}
                className="h-auto flex-col gap-1 rounded-2xl py-3"
              >
                {sending === "card_declined" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-blush" />
                )}
                <span className="text-xs font-bold">Card Declined</span>
              </Button>
            </div>
          </div>

          {error ? (
            <p className="mt-4 rounded-xl border border-coral/40 bg-coral/15 p-3 text-xs text-coral">
              {error}
            </p>
          ) : null}
        </div>

        {/* Live Dispatch Log */}
        {history.length > 0 ? (
          <div className="glass-surface rounded-[28px] p-6">
            <h2 className="text-sm font-bold text-blush">
              Dispatched to AWS S3 ({history.length})
            </h2>
            <div className="mt-3 space-y-2">
              {history.map((item) => (
                <div
                  key={item.orderId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-abyss/60 px-4 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-bold text-cream">
                      {item.orderId}
                    </span>{" "}
                    &rarr;{" "}
                    <span className="text-blush">{item.merchantName}</span> (INR{" "}
                    {item.amountInr} {item.rail})
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        item.outcome === "success" ? "healthy" : "coral"
                      }
                    >
                      {item.outcome}
                    </Badge>
                    <span className="text-[11px] text-cream/60">{item.at}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </motion.div>
    </div>
  );
}
