"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AgentMark } from "~/components/core/agent-mark";

interface StepFrameProps {
  title: string;
  description: string;
  position: number;
  /** null while the number of steps isn't known yet. */
  total: number | null;
  children: ReactNode;
}

export function StepFrame({
  title,
  description,
  position,
  total,
  children,
}: StepFrameProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Moves keyboard and screen reader users to the new screen.
  useEffect(() => {
    if (position > 1) headingRef.current?.focus();
  }, [position]);

  return (
    <div className="animate-in fade-in mx-auto w-full max-w-md px-5 py-10 duration-200 md:py-20">
      <div className="flex items-center justify-between">
        <AgentMark size={28} />
        {total !== null && (
          <p className="text-muted-foreground text-row tabular-nums">
            Step {position} of {total}
          </p>
        )}
      </div>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-10 text-2xl outline-none md:text-3xl"
      >
        {title}
      </h1>
      <p className="text-muted-foreground mt-3 leading-relaxed">
        {description}
      </p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
