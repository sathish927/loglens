"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Cpu, Database, HardDrive, Lock, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const STACK_ITEMS = [
  {
    id: "ec2",
    name: "EC2",
    icon: Cpu,
    role: "Log shipper & deterministic rule processor",
    detail:
      "Ships gzipped canonical JSON logs and runs sliding-window spike & recurrence evaluation with heartbeat reporting.",
    colorClass: "text-amber-300 border-amber-300/30 bg-amber-500/10",
  },
  {
    id: "s3",
    name: "S3",
    icon: HardDrive,
    role: "Raw & rejected log object storage (< 5 GB)",
    detail:
      "Stores valid gzipped logs in raw/ and malformed records in rejected/, with public access blocked and lifecycle expiry.",
    colorClass: "text-healthy border-healthy/30 bg-healthy/10",
  },
  {
    id: "dynamodb",
    name: "DynamoDB",
    icon: Database,
    role: "Signature state, alert cooldowns & TTL events",
    detail:
      "Tracks error signature counts, 30-minute alert cooldowns, processor heartbeats, and automatic TTL expiration.",
    colorClass: "text-sky-300 border-sky-300/30 bg-sky-500/10",
  },
  {
    id: "sns",
    name: "SNS",
    icon: Radio,
    role: "Diagnostic email digest delivery",
    detail:
      "Publishes structured incident summaries (what, where, since when, count, sanitized sample, next check) to subscribers.",
    colorClass: "text-coral border-coral/35 bg-coral/10",
  },
  {
    id: "iam",
    name: "IAM",
    icon: Lock,
    role: "Least-privilege EC2 instance roles",
    detail:
      "Zero hardcoded credentials; scoped strictly to the LogLens S3 bucket, DynamoDB table, and SNS topic.",
    colorClass: "text-blush border-blush/35 bg-blush/10",
  },
];

export function StackSection() {
  const [selectedId, setSelectedId] = useState<string>("ec2");
  const activeItem =
    STACK_ITEMS.find((item) => item.id === selectedId) ?? STACK_ITEMS[0];

  return (
    <div id="stack" className="lg:col-span-6 lg:border-r lg:border-blush/15 lg:pr-10">
      <Badge className="mb-6 px-5 py-1.5 text-sm font-medium">
        Tech Stack
      </Badge>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {STACK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isSelected = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              aria-pressed={isSelected}
              className={`glass-surface relative flex cursor-pointer flex-col items-center justify-center rounded-2xl px-3 py-5 text-center transition-colors ${
                isSelected
                  ? "border-blush/60 bg-blush/10"
                  : "hover:border-blush/40"
              }`}
            >
              {isSelected ? (
                <motion.span
                  layoutId="stack-liquid-line"
                  className="absolute -top-0.5 left-3 right-3 h-1 rounded-full bg-gradient-to-r from-crimson via-coral to-blush"
                />
              ) : null}
              <div
                className={`mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl border ${item.colorClass}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-xs font-semibold text-cream/90">
                {item.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected architecture detail */}
      <div className="glass-surface mt-4 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-blush">
            {activeItem.name} &mdash; {activeItem.role}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-cream/80">
          {activeItem.detail}
        </p>
      </div>
    </div>
  );
}
