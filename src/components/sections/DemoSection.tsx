"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SAMPLE_TRANSACTIONS = [
  {
    id: "ORD-88210",
    rail: "UPI",
    amount: "INR 340",
    status: "success" as const,
    headline: "All payments are going through smoothly",
    whatHappened:
      "Transactions are settling normally with no delays or failed confirmations.",
    guidance: "No action needed. Normal checkout operations can continue.",
  },
  {
    id: "ORD-88214",
    rail: "UPI",
    amount: "INR 620",
    status: "delayed" as const,
    headline: "Payment confirmations are delayed",
    whatHappened:
      "The payment network is taking longer than usual to confirm transactions, even though money may already be on hold.",
    guidance:
      "Ask customers to wait 5 minutes before trying again. Do not ask them to pay twice — pending payments will settle automatically.",
  },
  {
    id: "ORD-88219",
    rail: "CARD",
    amount: "INR 1,250",
    status: "failed" as const,
    headline: "Card or account details could not be verified",
    whatHappened:
      "The transaction was declined due to an expired card or mismatched verification details.",
    guidance:
      "Ask the customer to check their card expiry date or switch to UPI.",
  },
];

export function DemoSection() {
  const [selectedId, setSelectedId] = useState(SAMPLE_TRANSACTIONS[1].id);
  const selected =
    SAMPLE_TRANSACTIONS.find((t) => t.id === selectedId) ??
    SAMPLE_TRANSACTIONS[0];

  return (
    <section
      id="demo"
      className="relative mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-20"
    >
      <div className="glass-surface rounded-[28px] p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blush/15 pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="blush">Merchant Report Preview</Badge>
              <Badge>Sample data, plain-language clarity</Badge>
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-cream sm:text-3xl">
              Click Any Payment to See What Happened
            </h2>
          </div>

          <Button asChild size="default">
            <Link href="/login">
              <Lock className="h-4 w-4" />
              Open Merchant Portal
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Clickable Transaction List */}
          <div className="space-y-2.5 lg:col-span-5">
            {SAMPLE_TRANSACTIONS.map((tx) => {
              const isSelected = tx.id === selected.id;
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedId(tx.id)}
                  className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? "border-blush bg-blush/15"
                      : "border-blush/15 bg-abyss/55 hover:border-blush/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-cream">
                      {tx.id} &middot; {tx.amount}
                    </span>
                    <Badge
                      variant={tx.status === "success" ? "healthy" : "coral"}
                    >
                      {tx.status === "success"
                        ? "Success"
                        : tx.status === "delayed"
                        ? "Delayed"
                        : "Failed"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-cream/70">
                    {tx.rail} Checkout &middot; Click for report
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right: Plain-Language Report */}
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 rounded-2xl border border-blush/15 bg-abyss/55 p-5 lg:col-span-7"
          >
            <div className="flex items-center gap-2">
              {selected.status === "success" ? (
                <CheckCircle2 className="h-5 w-5 text-healthy" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-coral" />
              )}
              <h3 className="text-lg font-bold text-cream">
                {selected.headline}
              </h3>
            </div>

            <div className="rounded-xl bg-wine/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-blush">
                What Happened
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/85">
                {selected.whatHappened}
              </p>
            </div>

            <div className="rounded-xl border border-coral/25 bg-coral/10 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blush">
                <Sparkles className="h-3.5 w-3.5" />
                What To Do
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-cream">
                {selected.guidance}
              </p>
            </div>

            <p className="flex items-center gap-2 text-xs text-healthy">
              <ShieldCheck className="h-4 w-4" />
              All card numbers, UPI tokens, and emails are automatically removed
              before saving.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
