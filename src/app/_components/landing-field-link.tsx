import { ArrowUp } from "lucide-react";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";

/** Stands in for the field where JavaScript is off. */
export function LandingFieldLink() {
  return (
    <a
      href="/login?mode=register"
      className={cn(
        styles.paper,
        "bg-popover hover:bg-popover/90 focus-visible:ring-ring flex min-h-16 items-center justify-between gap-4 rounded-[2rem] py-1.5 pr-1.5 pl-7 text-[1.1875rem] outline-none focus-visible:ring-2 focus-visible:ring-offset-4",
      )}
    >
      Create an account
      <span className="bg-primary text-primary-foreground flex size-[3.25rem] shrink-0 items-center justify-center rounded-full">
        <ArrowUp aria-hidden className="size-5" />
      </span>
    </a>
  );
}
