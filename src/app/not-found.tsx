import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogLensMark } from "@/components/layout/Navbar";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-abyss px-4 text-center text-cream">
      <div className="glass-panel max-w-md rounded-[28px] p-8 sm:p-10">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-blush/25 bg-wine/60">
          <LogLensMark className="h-8 w-8 text-blush" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-coral">
          404 &mdash; Route Not Found
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-cream">
          Lost in the log stream.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-cream/75">
          The page you requested does not exist. Return to LogLens to explore
          the diagnostics pipeline.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Overview
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/login">Merchant Portal</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
