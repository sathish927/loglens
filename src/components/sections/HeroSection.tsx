"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { ArrowRight, CheckCircle2, Play, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogLensLettering } from "@/components/motion/LogLensLettering";
import { InflateText } from "@/components/motion/InflateText";
import { MagneticButton } from "@/components/motion/MagneticButton";

export function HeroSection() {
  const dashRef = useRef<HTMLDivElement>(null);
  const rotateX = useMotionValue(3);
  const rotateY = useMotionValue(-7);
  const smoothRotateX = useSpring(rotateX, { stiffness: 180, damping: 24 });
  const smoothRotateY = useSpring(rotateY, { stiffness: 180, damping: 24 });

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      typeof window !== "undefined" &&
      (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        window.matchMedia("(max-width: 1023px)").matches)
    ) {
      return;
    }
    const rect = dashRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rotateY.set(Math.max(-6, Math.min(6, nx * 12)) - 4);
    rotateX.set(Math.max(-6, Math.min(6, -ny * 12)) + 2);
  };

  const handlePointerLeave = () => {
    rotateX.set(3);
    rotateY.set(-7);
  };

  return (
    <section
      id="overview"
      className="relative mx-auto max-w-[1200px] px-4 pb-16 pt-10 sm:px-6 lg:pb-24 lg:pt-16"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Left: Lettering, Copy, CTAs */}
        <div className="lg:col-span-5">
          <LogLensLettering />

          <h1 className="hero-h1 font-semibold text-cream">
            Turn Chaos into{" "}
            <InflateText immediate className="font-extrabold italic text-blush">
              Clarity.
            </InflateText>
          </h1>

          <p className="mt-5 max-w-md text-base leading-relaxed text-cream/80 sm:text-lg">
            Structured log analytics and automated root-cause diagnostics
            pipeline
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <MagneticButton>
              <Button size="lg" onClick={() => scrollTo("pipeline")}>
                Explore Pipeline
                <ArrowRight className="h-4 w-4" />
              </Button>
            </MagneticButton>

            <button
              type="button"
              onClick={() => scrollTo("demo")}
              className="group inline-flex cursor-pointer items-center gap-3 rounded-full px-3 py-2 text-sm font-semibold text-cream/90 transition-colors hover:text-blush"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-blush/35 bg-blush/10 transition-colors group-hover:border-blush group-hover:bg-blush/20">
                <Play className="ml-0.5 h-4 w-4 fill-current text-blush" />
              </span>
              <span>Watch Demo</span>
            </button>
          </div>
        </div>

        {/* Right: Tilted Glass Dashboard */}
        <div className="lg:col-span-7">
          <div
            ref={dashRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="relative mx-auto max-w-[660px] [perspective:1200px]"
          >
            <motion.div
              style={{
                rotateX: smoothRotateX,
                rotateY: smoothRotateY,
                transformStyle: "preserve-3d",
              }}
              className="glass-panel rounded-[28px] p-4 sm:p-6"
            >
              {/* Window Top Bar */}
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-coral" />
                  <span className="h-2.5 w-2.5 rounded-full bg-blush" />
                  <span className="h-2.5 w-2.5 rounded-full bg-healthy" />
                </div>
                <span className="rounded-full border border-blush/20 bg-wine/50 px-2.5 py-0.5 text-[11px] font-medium text-cream/70">
                  Sample data preview
                </span>
              </div>

              {/* Bento Grid */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                {/* Top-Left: System Healthy */}
                <div className="glass-surface flex items-center gap-3.5 rounded-2xl p-4 sm:col-span-6">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-healthy/20">
                    <span className="h-3.5 w-3.5 rounded-full bg-healthy shadow-[0_0_12px_#A6D96A]" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-cream">
                      System Healthy
                    </p>
                    <p className="text-xs text-cream/65">
                      No critical incidents
                    </p>
                  </div>
                </div>

                {/* Top-Right: Mini Waveform */}
                <div className="glass-surface flex items-center justify-center rounded-2xl p-4 sm:col-span-6">
                  <svg
                    viewBox="0 0 220 56"
                    className="h-12 w-full"
                    aria-label="Baseline log throughput waveform"
                  >
                    <defs>
                      <linearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#EF6B72" stopOpacity="0.4" />
                        <stop offset="55%" stopColor="#FFC9B5" stopOpacity="0.95" />
                        <stop offset="100%" stopColor="#EF6B72" stopOpacity="0.5" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M4 36 C 24 36, 30 22, 48 24 C 66 26, 72 44, 92 42 C 110 40, 118 16, 136 18 C 154 20, 162 42, 180 34 C 194 28, 204 14, 216 26"
                      fill="none"
                      stroke="url(#waveGrad)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* Middle-Left: Error Spike Detected */}
                <div className="glass-surface relative overflow-hidden rounded-2xl p-4 sm:col-span-7">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-coral/25 text-coral">
                      <Zap className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-sm font-semibold text-cream">
                      Error Spike Detected
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-cream">
                    +243%
                  </p>
                  <svg
                    viewBox="0 0 240 64"
                    className="mt-1 h-14 w-full"
                    aria-label="Error spike area chart"
                  >
                    <defs>
                      <linearGradient id="spikeFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#EF6B72" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#EF6B72" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 54 L36 52 L64 46 L94 50 L122 38 L148 42 L176 28 L198 34 L224 10 L240 18 L240 64 L0 64 Z"
                      fill="url(#spikeFill)"
                    />
                    <path
                      d="M0 54 L36 52 L64 46 L94 50 L122 38 L148 42 L176 28 L198 34 L224 10 L240 18"
                      fill="none"
                      stroke="#EF6B72"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* Middle-Right: Coverage Donut */}
                <div className="glass-surface flex flex-col items-center justify-center rounded-2xl p-4 sm:col-span-5">
                  <div className="relative flex h-28 w-28 items-center justify-center">
                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke="rgba(255,210,200,0.14)"
                        strokeWidth="10"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke="#EF6B72"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray="238.76"
                        strokeDashoffset="4.5"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-lg font-bold text-cream">
                        98.7%
                      </span>
                      <span className="text-[11px] text-cream/70">
                        Coverage
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom: Root Cause Identified */}
                <div className="glass-surface flex items-center gap-3.5 rounded-2xl p-4 sm:col-span-12">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-healthy/20 text-healthy">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-cream">
                      Root Cause Identified
                    </p>
                    <p className="text-xs text-cream/75">
                      Auth Service — Token Timeout
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
