import Link from "next/link";
import { cn } from "~/lib/utils";
import { EthioClawBrand } from "./ethioclaw-brand";
import { WideContainer } from "./wide-container";

const LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/status", label: "Status" },
] as const;

interface SiteFooterProps {
  /** Lies in the sky where the landing page ends. */
  isInSky?: boolean;
}

export function SiteFooter({ isInSky }: SiteFooterProps) {
  return (
    <footer className={cn(isInSky && "absolute inset-x-0 bottom-0")}>
      <WideContainer className="flex flex-col gap-2 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between">
        <EthioClawBrand size="sm" />
        <nav
          aria-label="Footer"
          className={cn(
            "text-row -mx-3 flex flex-wrap",
            !isInSky && "text-muted-foreground",
          )}
        >
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="hover:text-foreground focus-visible:ring-ring rounded-control flex h-11 items-center px-3 transition-colors outline-none focus-visible:ring-2"
            >
              {label}
            </Link>
          ))}
        </nav>
      </WideContainer>
    </footer>
  );
}
