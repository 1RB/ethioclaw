import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

interface DisplayHeadingProps {
  children: ReactNode;
  className?: string;
}

export function DisplayHeading({ children, className }: DisplayHeadingProps) {
  return (
    <h2
      className={cn(
        "text-[min(clamp(2.75rem,1.4rem+5.4vw,7.25rem),14vw)] leading-[0.96] tracking-[-0.038em] text-balance",
        className,
      )}
    >
      {children}
    </h2>
  );
}
