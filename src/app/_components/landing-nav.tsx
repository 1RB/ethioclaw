import Link from "next/link";
import { ThemeToggle } from "~/components/core/theme-toggle";
import { EthioClawBrand } from "./ethioclaw-brand";
import { LandingHeader } from "./landing-header";
import { NavAccountLink } from "./nav-account-link";

const LINKS = [
  { href: "#approvals", label: "Approvals" },
  { href: "#asks", label: "What you can text" },
  { href: "#security", label: "Security" },
] as const;

export function LandingNav() {
  return (
    <LandingHeader>
      <div className="mx-auto flex min-h-16 max-w-[112rem] flex-wrap items-center justify-between gap-4 px-[min(1.25rem,5.2vw)] md:px-10">
        <EthioClawBrand size="md" logoLink="/" className="min-h-11" />
        <nav
          aria-label="Page sections"
          className="hidden items-center gap-1 text-[0.9375rem] md:flex"
        >
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="hover:bg-foreground/7 focus-visible:ring-ring flex h-11 items-center rounded-full px-3.5 transition-colors outline-none focus-visible:ring-2"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <div className="[&_button]:hover:bg-foreground/7 [&_button]:size-11 [&_button]:rounded-full">
            <ThemeToggle />
          </div>
          <NavAccountLink />
        </div>
      </div>
    </LandingHeader>
  );
}
