import React, { Suspense } from "react";
import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogLensMark } from "@/components/layout/Navbar";

export default function SignUpPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-clip bg-abyss px-4 py-12 text-cream">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-32 -top-32 h-[520px] w-[520px] rounded-full bg-crimson/25 blur-[140px]" />
        <div className="absolute -left-32 bottom-0 h-[480px] w-[480px] rounded-full bg-wine/45 blur-[140px]" />
      </div>

      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 text-cream">
          <LogLensMark className="text-blush" />
          <span className="text-base font-bold tracking-tight">LogLens</span>
        </Link>
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </Button>
      </div>

      <Suspense
        fallback={
          <div className="glass-panel rounded-[28px] p-8 text-sm text-cream/75">
            Loading sign-up...
          </div>
        }
      >
        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl="/login"
          forceRedirectUrl="/merchant"
        />
      </Suspense>
    </div>
  );
}
