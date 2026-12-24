import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

interface WideContainerProps {
  children: ReactNode;
  className?: string;
}

/** The landing page's gutters. Sections may let a piece run past them. */
export function WideContainer({ children, className }: WideContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[112rem] px-[min(1.25rem,5.2vw)] md:px-10",
        className,
      )}
    >
      {children}
    </div>
  );
}
