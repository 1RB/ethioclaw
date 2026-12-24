import Link from "next/link";
import { EthioClawBrand } from "./ethioclaw-brand";

const LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/status", label: "Status" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-border border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 sm:flex-row sm:items-center sm:justify-between md:px-8">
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
