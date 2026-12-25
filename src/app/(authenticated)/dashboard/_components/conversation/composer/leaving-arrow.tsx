"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";

/** The send button as it goes: its arrow leaves upwards, and what comes next fades in below. */
export function LeavingArrow() {
  const [isGone, setIsGone] = useState(false);
  if (isGone) return null;
  return (
    <span
      aria-hidden
      onAnimationEnd={({ target, currentTarget }) => {
        if (target === currentTarget) setIsGone(true);
      }}
      className="bg-primary text-primary-foreground animate-arrow-disc pointer-events-none absolute top-1.5 right-1.5 z-10 flex size-9 items-center justify-center rounded-full"
    >
      <ArrowUp className="animate-arrow-up size-5" />
    </span>
  );
}
