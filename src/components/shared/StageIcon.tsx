"use client";

import React from "react";
import { motion } from "motion/react";
import { Bell, Check, FileCode2, Filter, TrendingUp } from "lucide-react";

export type StageType = "ingest" | "classify" | "detect" | "alert";

interface StageIconProps {
  stage: StageType;
  active: boolean;
  done: boolean;
}

const ICONS: Record<StageType, React.ComponentType<{ className?: string }>> = {
  ingest: FileCode2,
  classify: Filter,
  detect: TrendingUp,
  alert: Bell,
};

/**
 * Rive-compatible StageIcon component (pipeline-icons.riv, state machine "Stage",
 * inputs: active (bool), done (trigger)). Currently renders the Motion + Lucide
 * fallback behind the same props until .riv assets are placed in public/assets/.
 */
export function StageIcon({ stage, active, done }: StageIconProps) {
  const Icon = ICONS[stage];

  return (
    <motion.div
      animate={{
        scale: active ? 1.08 : 1,
        rotate: active && stage === "alert" ? [0, -8, 8, -4, 0] : 0,
      }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-blush/25 bg-wine/70 text-blush"
    >
      <Icon className="h-6 w-6" />
      {done ? (
        <motion.span
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-healthy text-abyss shadow-md"
        >
          <Check className="h-3 w-3 stroke-[3]" />
        </motion.span>
      ) : null}
    </motion.div>
  );
}
