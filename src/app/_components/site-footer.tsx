import Link from "next/link";
import { cn } from "~/lib/utils";
import { EthioClawBrand } from "./ethioclaw-brand";

const LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/status", label: "Status" },
] as const;

interface SiteFooterProps {
  /** Lines up with the landing page instead of the text pages. */
  isWide?: boolean;
}

export function SiteFooter({ isWide }: SiteFooterProps) {
  return (
    <footer className="border-border border-t">
      <div
        className={cn(
          "mx-auto flex flex-col gap-2 px-5 py-6 sm:flex-row sm:items-center sm:justify-between",
          isWide ? "max-w-[112rem] md:px-10" : "max-w-6xl md:px-8",
        )}
      >
        <EthioClawBrand size="sm" />
        <nav
          aria-label="Footer"
          className="text-muted-foreground -mx-3 flex flex-wrap text-sm"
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
