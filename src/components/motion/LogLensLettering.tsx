"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const LETTERS = ["L", "o", "g", "L", "e", "n", "s"];

export function LogLensLettering() {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      const letters = gsap.utils.toArray<HTMLElement>(
        ".loglens-char",
        container
      );
      if (!letters.length) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(letters, {
          scaleX: 1,
          scaleY: 1,
          x: 0,
          y: 0,
          opacity: 1,
        });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Load-in elastic inflate
        const intro = gsap.fromTo(
          letters,
          {
            scaleX: 0.7,
            scaleY: 0.2,
            y: 40,
            opacity: 0,
            transformOrigin: "bottom center",
          },
          {
            keyframes: [
              { scaleX: 1.08, scaleY: 1.12, y: -4, opacity: 1, duration: 0.45 },
              { scaleX: 1, scaleY: 1, y: 0, opacity: 1, duration: 0.65 },
            ],
            ease: "elastic.out(1, 0.5)",
            stagger: 0.07,
            clearProps: "transform",
          }
        );

        // Scroll-out: drift apart and softly deflate, reverse on return
        const heroEl = document.getElementById("overview");
        if (heroEl) {
          gsap.to(letters, {
            x: (i) => (i - 3) * 14,
            y: -18,
            scaleX: 0.88,
            scaleY: 0.76,
            opacity: 0.3,
            transformOrigin: "bottom center",
            ease: "none",
            scrollTrigger: {
              trigger: heroEl,
              start: "top top",
              end: "bottom top",
              scrub: true,
              invalidateOnRefresh: true,
            },
          });
        }

        return () => {
          intro.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  return (
    <div ref={containerRef} className="mb-3 select-none" aria-label="LogLens">
      <span className="sr-only-text">LogLens</span>
      <div
        aria-hidden="true"
        className="inline-flex items-baseline text-[3.5rem] leading-none tracking-tight sm:text-[4.5rem] lg:text-[5rem]"
      >
        {LETTERS.map((char, idx) => (
          <span
            key={`${char}-${idx}`}
            className="loglens-char inflated-letter inline-block will-change-transform"
          >
            {char}
          </span>
        ))}
      </div>
    </div>
  );
}
