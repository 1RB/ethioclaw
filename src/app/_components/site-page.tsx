import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface SitePageProps {
  hasAccountLink?: boolean;
  children: ReactNode;
}

/** The small pages around the app. They lie on its calm light. */
export function SitePage({ hasAccountLink, children }: SitePageProps) {
  return (
    <div className="sky-page flex min-h-dvh flex-col">
      <header>
        <SiteHeader hasAccountLink={hasAccountLink} />
      </header>
      {children}
      <SiteFooter />
    </div>
  );
}
