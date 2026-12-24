import Link from "next/link";
import { ThemeToggle } from "~/components/core/theme-toggle";
import { EthioClawBrand } from "./ethioclaw-brand";
import { NavAccountLink } from "./nav-account-link";

const LINKS = [
  { href: "#approvals", label: "Approvals" },
  { href: "#asks", label: "What you can text" },
  { href: "#security", label: "Security" },
] as const;

export function LandingNav() {
  return (
    <header className="bg-background sticky top-0 z-50">
      <div className="mx-auto flex min-h-16 max-w-[112rem] flex-wrap items-center justify-between gap-4 px-[min(1.25rem,5.2vw)] md:px-10">
        <EthioClawBrand size="md" logoLink="/" className="min-h-11" />
        <nav
          aria-label="Page sections"
          className="text-muted-foreground hidden items-center gap-1 text-sm md:flex"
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
        <div className="flex items-center gap-2">
          <div className="[&_button]:size-11">
            <ThemeToggle />
          </div>
          <NavAccountLink />
        </div>
      </div>
    </header>
  );
}
