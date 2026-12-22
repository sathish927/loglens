"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { InflateText } from "@/components/motion/InflateText";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const RAW_DROPLETS = [
  { label: "[ERR] auth.py:42 timeout", pos: "left-4 top-6", x: -40, y: -24 },
  { label: "504 Gateway Time-out", pos: "right-4 top-8", x: 42, y: -20 },
  { label: "WARN: retry_count=7", pos: "left-8 bottom-6", x: -32, y: 22 },
  { label: "trace=null pid=9182", pos: "right-8 bottom-8", x: 36, y: 24 },
];

export function ProblemSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const droplets = gsap.utils.toArray<HTMLElement>(
        ".problem-droplet",
        section
      );
      if (!droplets.length) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(droplets, { x: 0, y: 0, opacity: 0.7, scale: 1 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        droplets.forEach((drop, idx) => {
          const cfg = RAW_DROPLETS[idx];
          gsap.fromTo(
            drop,
            { x: cfg.x, y: cfg.y, opacity: 0.9, scale: 1.05 },
            {
              x: 0,
              y: 0,
              opacity: 0.35,
              scale: 0.85,
              ease: "none",
              scrollTrigger: {
                trigger: section,
                start: "top 80%",
                end: "center center",
                scrub: true,
              },
            }
          );
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="problem"
      className="relative mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-20"
    >
      {/* Floating raw log droplets (merge into panel on scroll) */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative mx-auto max-w-4xl"
      >
        {RAW_DROPLETS.map((d) => (
          <div
            key={d.label}
            className={`problem-droplet glass-surface absolute hidden items-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] text-blush/90 md:inline-flex ${d.pos}`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[radial-gradient(circle_at_30%_30%,#FFF1EA,#EF6B72_55%,#4F0F19)]" />
            {d.label}
          </div>
        ))}
      </div>

      <div className="glass-panel relative mx-auto max-w-3xl rounded-[28px] px-6 py-10 text-center sm:px-12 sm:py-12">
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
          <Badge>The Problem</Badge>
        </div>

        <h2 className="section-h2 font-semibold text-cream">
          Unstructured logs.{" "}
          <InflateText className="font-bold italic text-coral">
            Recurring outages.
          </InflateText>
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-cream/80 sm:text-lg">
          Scattered log files and manual correlation slow down incident
          resolution, letting critical issues escalate.
        </p>

        <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-blush/15 bg-abyss/55 px-4 py-2 font-mono text-xs text-blush/90">
          <span className="text-coral">&rarr;</span>
          <span>
            {`{ "service": "auth", "level": "ERROR", "error_code": "AUTH_TOKEN_TIMEOUT" }`}
          </span>
        </div>

        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2">
          <span
            aria-hidden="true"
            className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-blush"
          >
            <ArrowDown className="h-4 w-4" />
          </span>
        </div>
      </div>
    </section>
  );
}
