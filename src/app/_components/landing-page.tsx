import { AppsSection } from "./apps-section";
import { ApprovalSection } from "./approval-section";
import { AsksSection } from "./asks-section";
import { BriefSection } from "./brief-section";
import { FinalCtaSection } from "./final-cta-section";
import { HeroSection } from "./hero-section";
import { LandingNav } from "./landing-nav";
import { PanelSection } from "./panel-section";
import { QuestionsSection } from "./questions-section";
import { SiteFooter } from "./site-footer";

export function LandingPage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <LandingNav />
      <main className="flex-1">
        <HeroSection />
        <ApprovalSection />
        <AppsSection />
        <BriefSection />
        <PanelSection />
        <AsksSection />
        <QuestionsSection />
        <FinalCtaSection />
      </main>
      <SiteFooter isInSky />
    </div>
  );
}
