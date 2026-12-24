import Link from "next/link";
import { ThemeToggle } from "~/components/core/theme-toggle";
import { Button } from "~/components/ui/button";
import { EthioClawBrand } from "./ethioclaw-brand";

const LINKS = [
  { href: "#example", label: "How it works" },
  { href: "#capabilities", label: "What it does" },
  { href: "#security", label: "Security" },
] as const;

export function LandingNav() {
  return (
    <header className="border-border bg-background sticky top-0 z-50 border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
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
          <div className="[&_button]:size-11 md:[&_button]:size-9">
            <ThemeToggle />
          </div>
          <Button asChild variant="outline" className="h-11 shadow-none md:h-9">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
