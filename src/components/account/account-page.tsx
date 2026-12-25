import type { ReactNode } from "react";
import Link from "next/link";
import { SiteBrand } from "~/app/_components/site-brand";
import { CatMark } from "~/components/cat/cat-mark";

interface AccountPageProps {
  title: string;
  children: ReactNode;
}

/** A page with nothing but one short form. */
export function AccountPage({ title, children }: AccountPageProps) {
  return (
    <div className="flex min-h-dvh flex-col px-5">
      <main className="mx-auto w-full max-w-sm flex-1 py-6 sm:py-20">
        <SiteBrand size="md" logoLink="/" className="min-h-11" />
        <div className="border-border mt-8 mb-6 flex items-end justify-between gap-4 border-b">
          <h1 className="pb-3 text-2xl sm:text-3xl">{title}</h1>
          {/* It lies on the line */}
          <CatMark height={34} className="-mb-px" />
        </div>
        {children}
      </main>
      <footer className="text-muted-foreground text-row mx-auto flex w-full max-w-sm gap-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <Link
          href="/privacy"
          className="hover:text-foreground flex h-11 items-center transition-colors"
        >
          Privacy
        </Link>
        <Link
          href="/terms"
          className="hover:text-foreground flex h-11 items-center transition-colors"
        >
          Terms
        </Link>
      </footer>
    </div>
  );
}
