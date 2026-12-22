"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

interface InflateTextProps {
  children: React.ReactNode;
  className?: string;
  immediate?: boolean;
}

export function InflateText({
  children,
  className,
  immediate = false,
}: InflateTextProps) {
  const textRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = textRef.current;
      if (!el) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = new SplitText(el, { type: "chars" });
        const chars = split.chars;

        gsap.set(chars, {
          display: "inline-block",
          transformOrigin: "bottom center",
        });

        const animConfig: gsap.TweenVars = {
          keyframes: [
            { scaleX: 1.08, scaleY: 1.12, y: -3, opacity: 1, duration: 0.35 },
            { scaleX: 1, scaleY: 1, y: 0, opacity: 1, duration: 0.55 },
          ],
          ease: "elastic.out(1, 0.5)",
          stagger: 0.035,
        };

        if (!immediate) {
          animConfig.scrollTrigger = {
            trigger: el,
            start: "top 85%",
            toggleActions: "play none none reverse",
          };
        }

        gsap.fromTo(
          chars,
          { scaleX: 0.7, scaleY: 0.2, y: 24, opacity: 0 },
          animConfig
        );

        return () => {
          split.revert();
        };
      });

      return () => mm.revert();
    },
    { scope: textRef }
  );

  return (
    <span ref={textRef} className={cn("inline-block", className)}>
      {children}
    </span>
  );
}
