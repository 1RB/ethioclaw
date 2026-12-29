import type { ReactNode } from "react";
import { SitePage } from "./site-page";

interface LegalLayoutProps {
  title: string;
  lastUpdated: string;
  children: ReactNode;
}

export function LegalLayout({
  title,
  lastUpdated,
  children,
}: LegalLayoutProps) {
  return (
    <SitePage>
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10 md:py-20">
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        <p className="text-muted-foreground text-row mt-3">
          Last updated: {lastUpdated}
        </p>
        <article className="prose-custom mt-10 break-words">{children}</article>
      </main>
    </SitePage>
  );
}
