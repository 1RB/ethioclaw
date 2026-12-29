import type { ReactNode } from "react";
import { SitePage } from "~/app/_components/site-page";

interface AccountPageProps {
  title: string;
  /** Off by default, since most of these pages are about signing in. */
  hasAccountLink?: boolean;
  children: ReactNode;
}

/** A page with nothing but one short form, or a few words. */
export function AccountPage({
  title,
  hasAccountLink = false,
  children,
}: AccountPageProps) {
  return (
    <SitePage hasAccountLink={hasAccountLink}>
      <main className="flex-1 px-5 py-6 sm:py-20">
        <div className="mx-auto max-w-sm">
          <h1 className="mb-6 text-2xl sm:text-3xl">{title}</h1>
          {children}
        </div>
      </main>
    </SitePage>
  );
}
