import Link from "next/link";
import { cn } from "~/lib/utils";
import { EthioClawBrand } from "./ethioclaw-brand";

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
      <div
        className={cn(
          "mx-auto flex flex-col gap-2 px-5 py-6 sm:flex-row sm:items-center sm:justify-between",
          isInSky
            ? "max-w-[112rem] px-[min(1.25rem,5.2vw)] pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-10"
            : "max-w-6xl md:px-8",
        )}
      >
        <EthioClawBrand size="sm" />
        <nav
          aria-label="Footer"
          className={cn(
            "-mx-3 flex flex-wrap text-sm",
            !isInSky && "text-muted-foreground",
          )}
        >
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="hover:text-foreground focus-visible:ring-ring flex h-11 items-center rounded-md px-3 transition-colors outline-none focus-visible:ring-2"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
