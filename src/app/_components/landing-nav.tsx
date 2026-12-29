import Link from "next/link";
import { LandingHeader } from "./landing-header";
import { SiteHeader } from "./site-header";

const LINKS = [
  { href: "#approvals", label: "Approvals" },
  { href: "#asks", label: "Examples" },
  { href: "#questions", label: "Questions" },
] as const;

export function LandingNav() {
  return (
    <LandingHeader>
      <SiteHeader>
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
      </SiteHeader>
    </LandingHeader>
  );
}
