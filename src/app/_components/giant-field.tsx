"use client";

import { useEffect, useRef, useState } from "react";
import { FirstMessageField } from "~/components/account/first-message-field";
import { readFirstMessage } from "~/lib/first-message";
import { cn } from "~/lib/utils";
import { GiantFieldLink } from "./giant-field-link";
import { GIANT_FIELD_SIZE, type GiantFieldPlace } from "./giant-field-shape";
import styles from "./hero-sky.module.css";
import { useIsSignedIn } from "./use-is-signed-in";

const DISABLED_SEND =
  "[&_button:disabled]:bg-primary [&_button:disabled]:text-primary-foreground [&_button:disabled]:pointer-events-none";

/** The first-message field at the size of its place, see `GIANT_FIELD_SIZE`. */
const PILL: Record<GiantFieldPlace, string> = {
  hero: cn(
    "flex flex-col",
    styles.paper,
    "[&>div]:bg-popover [&>div]:rounded-[2rem] [&>div]:text-left [&>div]:shadow-[0_0_0_1px_var(--glass-line,var(--border)),0_14px_34px_-16px_rgb(24_64_130/0.3)] [&>div]:backdrop-filter-none",
    "[&_textarea]:text-[1em]! [&_textarea]:leading-[1.5] [&_textarea]:py-[0.93em] [&_textarea]:pl-7",
    "[&_button]:my-1.5 [&_button]:size-[3.25rem]",
    DISABLED_SEND,
    "[&>p]:order-last [&>p]:px-0 [&>p]:pt-4 [&>p]:pb-0 [&>p]:text-sm [&>p]:text-[#1f2b3a] dark:[&>p]:text-[#f1f1f7] dark:[&>p]:[text-shadow:0_0_2px_rgb(50_25_50/0.9),0_0_6px_rgb(50_25_50/0.8),0_0_14px_rgb(50_25_50/0.7)]",
  ),
  end: cn(
    "[&>div]:border-foreground [&>div]:rounded-[1.08em] [&>div]:border-2",
    "[&>div]:focus-within:border-foreground [&>div]:focus-within:ring-foreground/12 [&>div]:focus-within:ring-[0.12em]",
    "[&_textarea]:field-sizing-content [&_textarea]:my-[0.35em] [&_textarea]:max-h-[2.65em] [&_textarea]:px-[0.7em] [&_textarea]:py-[0.15em] [&_textarea]:text-[1em]! [&_textarea]:leading-[1.15] [&_textarea]:font-medium [&_textarea]:tracking-[-0.03em]",
    // Smaller once it takes more than two lines, so that more of it is in view
    "data-long:[&_textarea]:my-[0.91em] data-long:[&_textarea]:max-h-[5.5em] data-long:[&_textarea]:px-[1.1em] data-long:[&_textarea]:text-[0.62em]! data-long:[&_textarea]:leading-[1.3] data-long:[&_textarea]:tracking-[-0.02em]",
    "[&_button]:m-[0.26em] [&_button]:size-[1.6em] [&_button_svg]:size-[0.75em]",
    DISABLED_SEND,
    "[&>p]:px-0 [&>p]:pb-3 [&>p]:text-[clamp(0.9375rem,0.85rem+0.3vw,1.125rem)] [&>p]:leading-snug",
  ),
};

interface GiantFieldProps {
  place: GiantFieldPlace;
  shouldFocus?: boolean;
  className?: string;
}

/** The page has two of these. What is typed in one is in the other when it comes into view. */
export function GiantField({
  place,
  shouldFocus = false,
  className,
}: GiantFieldProps) {
  const isSignedIn = useIsSignedIn();
  const rootRef = useRef<HTMLDivElement>(null);
  const [copy, setCopy] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      const field = root.querySelector("textarea");
      if (!field || field === document.activeElement) return;
      if (field.value === (readFirstMessage()?.text ?? "")) return;
      // The field reads the kept text when it starts
      setCopy((current) => current + 1);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      className={cn(
        // The panel stands over it and quotes what it says
        "transition-opacity duration-150 [body:has(dialog[data-state=open])_&]:opacity-0",
        className,
      )}
    >
      <noscript>
        <style>{"[data-giant-field]{display:none}"}</style>
        <GiantFieldLink place={place} />
      </noscript>
      <div
        data-giant-field
        className={GIANT_FIELD_SIZE[place]}
        onClick={({ target }) => {
          if (!(target instanceof HTMLElement)) return;
          if (target.closest("button, a, textarea, p")) return;
          rootRef.current?.querySelector("textarea")?.focus();
        }}
      >
        <FirstMessageField
          key={copy}
          size={place === "end" ? "large" : "normal"}
          shouldFocus={shouldFocus && copy === 0}
          isSignedIn={isSignedIn}
          className={PILL[place]}
        />
      </div>
    </div>
  );
}
