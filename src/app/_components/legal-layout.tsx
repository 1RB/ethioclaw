import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "~/components/ui/button";
import { EthioClawBrand } from "./ethioclaw-brand";
import { SiteFooter } from "./site-footer";

interface LegalLayoutProps {
  title: string;
  lastUpdated: string;
  children: ReactNode;
}

export function LegalLayout({ title, lastUpdated, children }: LegalLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-border border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
          <EthioClawBrand size="md" logoLink="/" className="min-h-11" />
          <Button asChild variant="outline" className="h-11 shadow-none md:h-9">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-14 md:py-20">
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        <p className="text-muted-foreground mt-3 text-sm">
          Last updated: {lastUpdated}
        </p>
        <article className="prose-custom mt-10 break-words">{children}</article>
      </main>
      <SiteFooter />
    </div>
  );
}
