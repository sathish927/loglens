"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  Bell,
  Database,
  FileCode2,
  ShieldCheck,
  Tag,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface CapabilityItem {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  detail: string;
}

const CAPABILITIES: CapabilityItem[] = [
  {
    id: "schema",
    title: "Structured Payment Validation",
    icon: FileCode2,
    summary: "Every transaction event is verified before analysis.",
    detail:
      "Validates incoming payment logs against a strict canonical schema and isolates corrupted payloads automatically so reports stay accurate.",
  },
  {
    id: "ingest",
    title: "Encrypted Cloud Ledger",
    icon: Database,
    summary: "Compressed, cost-efficient storage built to scale.",
    detail:
      "Stores compressed transaction logs with automated retention policies and strict storage budgets—keeping observability affordable for every merchant.",
  },
  {
    id: "classify",
    title: "Instant Failure Classification",
    icon: Tag,
    summary: "Groups identical payment issues automatically.",
    detail:
      "Maps gateway timeouts, network drops, and card validation errors into clear categories and stable signatures without manual log searching.",
  },
  {
    id: "detect",
    title: "Anomaly & Delay Detection",
    icon: TrendingUp,
    summary: "Catches checkout slowdowns before they escalate.",
    detail:
      "Monitors sliding 5-minute windows against historical baselines to spot sudden confirmation delays and recurring payment failures.",
  },
  {
    id: "alerts",
    title: "Plain-Language Merchant Reports",
    icon: Bell,
    summary: "Clear guidance that prevents duplicate customer charges.",
    detail:
      "Translates complex failure codes into plain-language advisories telling merchants what happened and whether to wait or retry.",
  },
  {
    id: "privacy",
    title: "Zero-PII Privacy Protection",
    icon: ShieldCheck,
    summary: "Customer card and token data is never exposed.",
    detail:
      "Automatically strips card numbers, UPI tokens, bearer secrets, and email addresses before any record is saved or displayed.",
  },
];

export function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<CapabilityItem | null>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;
      const cards = gsap.utils.toArray<HTMLElement>(".feature-card", section);
      if (!cards.length) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(cards, { scale: 1, opacity: 1, y: 0 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          cards,
          { scale: 0.88, y: 24, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: "back.out(1.4)",
            scrollTrigger: {
              trigger: section,
              start: "top 80%",
              once: true,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="features"
      className="relative mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-20"
    >
      <div className="mb-8 flex justify-center">
        <Badge className="px-5 py-1.5 text-sm font-medium">
          Core Capabilities
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {CAPABILITIES.map((cap) => {
          const Icon = cap.icon;
          return (
            <Card
              key={cap.id}
              className="feature-card rounded-2xl border-blush/20 p-0 transition-colors hover:border-blush/50 hover:bg-blush/10"
            >
              <button
                type="button"
                onClick={() => setSelected(cap)}
                className="group flex h-full w-full cursor-pointer flex-col items-center justify-start p-5 text-center"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-blush/20 bg-wine/50 text-blush transition-transform group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-medium leading-snug text-cream/90">
                  {cap.title}
                </h3>
                <span className="mt-2 text-[11px] font-semibold text-blush/80 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  Learn more &rarr;
                </span>
              </button>
            </Card>
          );
        })}
      </div>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent>
          {selected ? (
            <DialogHeader>
              <DialogTitle>{selected.title}</DialogTitle>
              <DialogDescription className="pt-1 font-medium text-cream/90">
                {selected.summary}
              </DialogDescription>
              <p className="pt-3 text-sm leading-relaxed text-cream/80">
                {selected.detail}
              </p>
            </DialogHeader>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
