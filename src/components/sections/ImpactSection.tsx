"use client";

import React, { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LogLensMark } from "@/components/layout/Navbar";
import { InflateText } from "@/components/motion/InflateText";
import { MagneticButton } from "@/components/motion/MagneticButton";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function ImpactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const ring = ringRef.current;
      if (!section || !ring) return;

      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          gsap.to(ring, {
            rotation: 180,
            scale: 1.06,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "center center",
              end: "+=80%",
              pin: true,
              scrub: 0.5,
              anticipatePin: 1,
            },
          });
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="impact"
      className="relative mx-auto max-w-[1200px] px-4 pb-12 pt-14 sm:px-6 lg:pt-20"
    >
      <div className="glass-panel rounded-[28px] p-8 sm:p-12">
        <div className="flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <Badge className="mb-5 px-5 py-1.5 text-sm font-medium">
              The Impact
            </Badge>
            <h2 className="section-h2 font-semibold text-cream">
              Faster Diagnoses.{" "}
              <InflateText className="font-bold italic text-coral">
                Higher Uptime.
              </InflateText>
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-cream/80">
              A rule-based, automated diagnostics service that keeps your
              checkout reliable and protects customers from duplicate charges.
            </p>
          </div>

          <div
            ref={ringRef}
            aria-hidden="true"
            className="relative flex h-36 w-36 shrink-0 items-center justify-center self-end will-change-transform sm:self-center"
          >
            <div className="absolute inset-0 rounded-full bg-coral/20 blur-2xl" />
            <svg viewBox="0 0 120 120" className="h-full w-full">
              <defs>
                <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FFF1EA" />
                  <stop offset="35%" stopColor="#FFC9B5" />
                  <stop offset="70%" stopColor="#9A2533" />
                  <stop offset="100%" stopColor="#4F0F19" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="42"
                fill="none"
                stroke="url(#ringGrad)"
                strokeWidth="16"
              />
              <circle
                cx="60"
                cy="60"
                r="42"
                fill="none"
                stroke="rgba(255,241,234,0.35)"
                strokeWidth="2"
                strokeDasharray="60 180"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-14 flex flex-col items-center justify-between gap-6 border-t border-blush/15 pt-8 sm:flex-row">
        <div className="flex items-center gap-2.5 text-cream">
          <LogLensMark className="text-blush" />
          <span className="text-base font-bold tracking-tight">LogLens</span>
        </div>

        <MagneticButton>
          <Button asChild size="lg">
            <Link href="/login">
              Open Merchant Portal
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </MagneticButton>
      </footer>
    </section>
  );
}
