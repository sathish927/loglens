"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { motion } from "motion/react";
import { ArrowRight, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "pipeline", label: "How It Works" },
  { id: "demo", label: "Live Preview" },
  { id: "features", label: "Capabilities" },
  { id: "impact", label: "Impact" },
];

export function LogLensMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-7", className)}
    >
      <path
        d="M16 4L29 27H3L16 4Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M16 11L23 24H9L16 11Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        opacity="0.8"
      />
      <path d="M16 17L19 22H13L16 17Z" fill="currentColor" opacity="0.9" />
    </svg>
  );
}

export function Navbar() {
  const [activeId, setActiveId] = useState("overview");

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.id)
    ).filter((el): el is HTMLElement => Boolean(el));

    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const handleNavClick = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full px-4 pt-4 sm:px-6">
      <nav
        aria-label="Primary navigation"
        className="glass-panel mx-auto flex max-w-[1200px] items-center justify-between rounded-full px-4 py-2.5 sm:px-6"
      >
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick("overview");
          }}
          className="flex items-center gap-2.5 text-cream transition-opacity hover:opacity-90"
        >
          <LogLensMark className="text-blush" />
          <span className="text-base font-bold tracking-tight">LogLens</span>
        </a>

        {/* Desktop Nav with Motion sliding active pill */}
        <ul className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  className={cn(
                    "relative inline-block rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                    isActive ? "text-cream" : "text-cream/75 hover:text-cream"
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 -z-10 rounded-full border border-blush/35 bg-blush/10"
                    />
                  ) : null}
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <Show when="signed-out">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link href="/sign-up">
                Sign Up
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </Show>
          <Show when="signed-in">
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link href="/merchant">
                Merchant Portal
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <UserButton />
          </Show>

          {/* Mobile Menu */}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetTitle className="flex items-center gap-2">
                <LogLensMark className="h-6 w-6 text-blush" />
                <span>LogLens</span>
              </SheetTitle>
              <ul className="mt-8 flex flex-col gap-2">
                {NAV_ITEMS.map((item) => (
                  <li key={item.id}>
                    <SheetClose asChild>
                      <a
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          handleNavClick(item.id);
                        }}
                        className={cn(
                          "block rounded-2xl px-4 py-3 text-base font-medium transition-colors",
                          activeId === item.id
                            ? "bg-blush/15 text-blush"
                            : "text-cream/80 hover:bg-blush/10 hover:text-cream"
                        )}
                      >
                        {item.label}
                      </a>
                    </SheetClose>
                  </li>
                ))}
              </ul>
              <div className="mt-auto space-y-2 pt-6">
                <Show when="signed-out">
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/login">Sign In</Link>
                  </Button>
                  <Button asChild className="w-full">
                    <Link href="/sign-up">
                      Sign Up
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </Show>
                <Show when="signed-in">
                  <Button asChild className="w-full">
                    <Link href="/merchant">
                      Merchant Portal
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </Show>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
