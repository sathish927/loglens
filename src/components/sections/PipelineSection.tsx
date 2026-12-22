"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { InflateText } from "@/components/motion/InflateText";
import { StageIcon, type StageType } from "@/components/shared/StageIcon";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STAGES: Array<{
  id: StageType;
  title: string;
  subtitle: string;
}> = [
  { id: "ingest", title: "Ingest", subtitle: "(JSON Logs)" },
  { id: "classify", title: "Classify", subtitle: "(Severity & Component)" },
  { id: "detect", title: "Detect", subtitle: "(Spikes & Patterns)" },
  { id: "alert", title: "Alert & Diagnose", subtitle: "" },
];

export function PipelineSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [doneCount, setDoneCount] = useState<number>(0);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const fills = gsap.utils.toArray<HTMLElement>(".vessel-fill", section);
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(fills, { scaleY: 1, transformOrigin: "bottom center" });
        setActiveIndex(3);
        setDoneCount(4);
      });

      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.set(fills, { scaleY: 0, transformOrigin: "bottom center" });
        gsap.to(fills, {
          scaleY: 1,
          stagger: 0.15,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: {
            trigger: section,
            start: "top 75%",
            toggleActions: "play none none reverse",
            onEnter: () => {
              setActiveIndex(3);
              setDoneCount(4);
            },
            onLeaveBack: () => {
              setActiveIndex(-1);
              setDoneCount(0);
            },
          },
        });
      });

      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.set(fills, { scaleY: 0, transformOrigin: "bottom center" });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "center center",
            end: "+=250%",
            pin: true,
            scrub: 0.5,
            anticipatePin: 1,
            onUpdate: (self) => {
              const p = self.progress;
              const stage = Math.min(3, Math.floor(p * 4));
              setActiveIndex(p > 0.02 ? stage : -1);
              setDoneCount(Math.floor(p * 4.2));
            },
          },
        });

        fills.forEach((fill, idx) => {
          tl.to(
            fill,
            { scaleY: 1, duration: 1, ease: "none" },
            idx * 0.9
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
      id="pipeline"
      className="relative mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:py-24"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left: Solution Copy */}
        <div className="lg:col-span-4 lg:border-r lg:border-blush/15 lg:pr-8">
          <h2 className="section-h2 font-semibold text-cream">
            Our{" "}
            <InflateText className="font-bold italic text-coral">
              Solution
            </InflateText>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-cream/80 sm:text-lg">
            A deterministic payment diagnostics service built for reliability.
          </p>
          <p className="mt-3 text-sm font-semibold italic tracking-wide text-blush">
            Ingest. Classify. Detect. Diagnose.
          </p>
        </div>

        {/* Right: 4-Stage Pipeline */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:flex lg:items-stretch lg:justify-between lg:gap-2">
            {STAGES.map((stage, index) => {
              const isActive = activeIndex === index;
              const isDone = doneCount > index;
              return (
                <React.Fragment key={stage.id}>
                  <div className="glass-surface relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl px-4 py-6 text-center transition-colors hover:border-blush/40">
                    {/* Vessel liquid fill (transform-only) */}
                    <div
                      aria-hidden="true"
                      className="vessel-fill pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-crimson/55 via-coral/20 to-transparent"
                    />
                    <div className="mb-3">
                      <StageIcon
                        stage={stage.id}
                        active={isActive}
                        done={isDone}
                      />
                    </div>
                    <h3 className="text-base font-bold text-cream">
                      {stage.title}
                    </h3>
                    {stage.subtitle ? (
                      <p className="mt-1 text-xs text-cream/70">
                        {stage.subtitle}
                      </p>
                    ) : null}
                  </div>
                  {index < STAGES.length - 1 ? (
                    <div
                      aria-hidden="true"
                      className="hidden items-center justify-center text-blush/60 lg:flex"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  ) : null}
                </React.Fragment>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-center">
            <Badge className="px-5 py-1.5 text-xs font-semibold text-cream/90">
              Zero-PII Automated Diagnostics
            </Badge>
          </div>
        </div>
      </div>
    </section>
  );
}
