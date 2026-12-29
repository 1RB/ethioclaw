import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

interface DisplayHeadingProps {
  children: ReactNode;
  className?: string;
}

/** As light as the headline of the hero, which stays the largest. */
export function DisplayHeading({ children, className }: DisplayHeadingProps) {
  return (
    <h2
      className={cn(
        "text-[min(clamp(2.5rem,1.4rem+4vw,5.75rem),13vw)] leading-none font-[450] tracking-[-0.05em] text-balance",
        className,
      )}
    >
      {children}
    </h2>
  );
}
