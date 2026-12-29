import type { ReactNode } from "react";
import { ThemeToggle } from "~/components/core/theme-toggle";
import { EthioClawBrand } from "./ethioclaw-brand";
import { NavAccountLink } from "./nav-account-link";
import { WideContainer } from "./wide-container";

interface SiteHeaderProps {
  /** Off where the page itself is about signing in. */
  hasAccountLink?: boolean;
  /** In the middle, on the landing page. */
  children?: ReactNode;
}

/** The row at the top of every page outside the app. */
export function SiteHeader({
  hasAccountLink = true,
  children,
}: SiteHeaderProps) {
  return (
    <WideContainer className="flex min-h-16 flex-wrap items-center justify-between gap-4">
      <EthioClawBrand size="md" logoLink="/" className="min-h-11" />
      {children}
      <div className="flex items-center gap-2">
        <ThemeToggle />
        {hasAccountLink && <NavAccountLink />}
      </div>
    </WideContainer>
  );
}
