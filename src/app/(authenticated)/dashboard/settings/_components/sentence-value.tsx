"use client";

import { cn } from "~/lib/utils";
import { useOpenRow } from "../../_components/shell/use-open-row";

interface SentenceValueProps {
  id: string;
  /** What it is, for a screen reader. */
  label: string;
  /** The element its form shows in. */
  controls: string;
  children: string;
}

/** A word of the sentence that can be changed. */
export function SentenceValue({
  id,
  label,
  controls,
  children,
}: SentenceValueProps) {
  const isOpen = useOpenRow(({ openId }) => openId === id);

  return (
    <button
      type="button"
      aria-label={`${label}: ${children}. Change`}
      aria-expanded={isOpen}
      aria-controls={isOpen ? controls : undefined}
      onClick={() => useOpenRow.getState().toggle(id)}
      className={cn(
        "press focus-visible:ring-ring relative max-w-full rounded-2xl px-2.5 text-left align-baseline leading-8 break-words outline-none after:absolute after:-inset-1.5 focus-visible:ring-2",
        isOpen
          ? "bg-primary text-primary-foreground"
          : "raised text-foreground",
      )}
    >
      {children}
    </button>
  );
}
