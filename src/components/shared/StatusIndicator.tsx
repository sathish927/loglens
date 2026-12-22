"use client";

import React from "react";
import { motion } from "motion/react";
import { Activity, CheckCircle2, Zap } from "lucide-react";

interface StatusIndicatorProps {
  /** 0 = healthy, 1 = spike, 2 = diagnosed */
  level: 0 | 1 | 2;
}

/**
 * Rive-compatible StatusIndicator component (status.riv, state machine "Status",
 * input: level (0|1|2)). Uses Motion + Lucide fallback behind identical props.
 */
export function StatusIndicator({ level }: StatusIndicatorProps) {
  if (level === 1) {
    return (
      <motion.div
        key="spike"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: [1, 1.08, 1], opacity: 1 }}
        transition={{ duration: 0.45 }}
        className="flex items-center gap-2 text-coral"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-coral/20">
          <Zap className="h-4 w-4" />
        </span>
        <span className="text-sm font-semibold">Error Spike Detected</span>
      </motion.div>
    );
  }

  if (level === 2) {
    return (
      <motion.div
        key="diagnosed"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex items-center gap-2 text-healthy"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-healthy/20">
          <CheckCircle2 className="h-4 w-4" />
        </span>
        <span className="text-sm font-semibold">Root Cause Diagnosed</span>
      </motion.div>
    );
  }

  return (
    <motion.div
      key="healthy"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex items-center gap-2 text-healthy"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-healthy/20">
        <Activity className="h-4 w-4" />
      </span>
      <span className="text-sm font-semibold">System Healthy</span>
    </motion.div>
  );
}
