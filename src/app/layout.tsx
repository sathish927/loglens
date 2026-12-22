import type { Metadata } from "next";
import { Albert_Sans, Titan_One } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import "./globals.css";

const albertSans = Albert_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-albert-sans",
  display: "swap",
});

const titanOne = Titan_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-titan-one",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: "LogLens — Turn Chaos into Clarity",
  description:
    "Structured log analytics and automated root-cause diagnostics pipeline on AWS. Ingest, classify, detect, and diagnose.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${albertSans.variable} ${titanOne.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-abyss text-cream selection:bg-coral/40 selection:text-cream">
        <ClerkProvider signInUrl="/login" signUpUrl="/sign-up">
          <SmoothScrollProvider>{children}</SmoothScrollProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
