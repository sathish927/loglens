import { Navbar } from "@/components/layout/Navbar";
import { LiquidLayer } from "@/components/motion/LiquidLayer";
import { HeroSection } from "@/components/sections/HeroSection";
import { ProblemSection } from "@/components/sections/ProblemSection";
import { PipelineSection } from "@/components/sections/PipelineSection";
import { DemoSection } from "@/components/sections/DemoSection";
import { FeaturesSection } from "@/components/sections/FeaturesSection";
import { ImpactSection } from "@/components/sections/ImpactSection";

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-abyss text-cream">
      {/* Ambient wine & crimson depth layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full bg-crimson/25 blur-[140px]" />
        <div className="absolute -left-32 top-[38%] h-[520px] w-[520px] rounded-full bg-wine/50 blur-[140px]" />
        <div className="absolute bottom-[-12%] right-[-10%] h-[560px] w-[560px] rounded-full bg-crimson/20 blur-[140px]" />
      </div>

      <LiquidLayer />

      <Navbar />

      <main>
        <HeroSection />
        <ProblemSection />
        <PipelineSection />
        <DemoSection />
        <FeaturesSection />
        <ImpactSection />
      </main>
    </div>
  );
}
