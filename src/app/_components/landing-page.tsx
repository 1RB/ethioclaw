import { CapabilitiesSection } from "./capabilities-section";
import { ExampleSection } from "./example-section";
import { FinalCtaSection } from "./final-cta-section";
import { HeroSection } from "./hero-section";
import { LandingNav } from "./landing-nav";
import { SecuritySection } from "./security-section";
import { SiteFooter } from "./site-footer";

export function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <LandingNav />
      <main className="flex-1">
        <HeroSection />
        <ExampleSection />
        <CapabilitiesSection />
        <SecuritySection />
        <FinalCtaSection />
      </main>
      <SiteFooter />
    </div>
  );
}
