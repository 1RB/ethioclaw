import { ArrowUp } from "lucide-react";
import { cn } from "~/lib/utils";
import { GIANT_FIELD_SIZE, type GiantFieldPlace } from "./giant-field-shape";

/** Stands in for the field where JavaScript is off. */
export function GiantFieldLink({ place }: { place: GiantFieldPlace }) {
  return (
    <a
      href="/login?mode=register"
      className={cn(
        "border-foreground hover:bg-accent focus-visible:ring-ring flex items-center justify-between gap-4 rounded-[1.08em] border-2 p-[0.26em] pl-[0.7em] leading-[1.15] font-medium tracking-[-0.03em] outline-none focus-visible:ring-2 focus-visible:ring-offset-4",
        GIANT_FIELD_SIZE[place],
      )}
    >
      Create an account
      <span className="bg-primary text-primary-foreground flex size-[1.6em] shrink-0 items-center justify-center rounded-full">
        <ArrowUp aria-hidden className="size-[0.75em]" />
      </span>
    </a>
  );
}
