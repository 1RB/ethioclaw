"use client";

import { useEffect, useRef, useState } from "react";
import { FirstMessageField } from "~/components/account/first-message-field";
import { readFirstMessage } from "~/lib/first-message";
import { cn } from "~/lib/utils";
import { GiantFieldLink } from "./giant-field-link";
import { GIANT_FIELD_SIZE, type GiantFieldPlace } from "./giant-field-shape";
import { useIsSignedIn } from "./use-is-signed-in";

/** The first-message field at the size of this page. Everything in it is in em. */
const PILL = cn(
  "[&>div]:border-foreground [&>div]:rounded-[1.08em] [&>div]:border-2",
  "[&>div]:focus-within:border-foreground [&>div]:focus-within:ring-foreground/12 [&>div]:focus-within:ring-[0.12em]",
  "[&_textarea]:field-sizing-content [&_textarea]:my-[0.35em] [&_textarea]:max-h-[2.65em] [&_textarea]:pr-[0.2em] [&_textarea]:pl-[0.7em] [&_textarea]:py-[0.15em] [&_textarea]:text-[1em]! [&_textarea]:leading-[1.15] [&_textarea]:font-medium [&_textarea]:tracking-[-0.03em]",
  // Smaller once it takes more than two lines, so that more of it is in view
  "data-long:[&_textarea]:my-[0.91em] data-long:[&_textarea]:max-h-[5.5em] data-long:[&_textarea]:pr-[0.3em] data-long:[&_textarea]:pl-[1.1em] data-long:[&_textarea]:text-[0.62em]! data-long:[&_textarea]:leading-[1.3] data-long:[&_textarea]:tracking-[-0.02em]",
  "[&_[data-send]]:m-[0.26em] [&_[data-send]]:h-[1.6em] [&_[data-send]]:w-auto [&_[data-send]]:min-w-[1.6em] [&_[data-send]_svg]:size-[0.75em]",
  // The arrow stays where it is when the words in front of it go
  "[&_[data-send]]:gap-[0.3em] [&_[data-send]]:px-[0.425em] [&_label]:pl-[0.65em] [&_[data-send]_span]:text-[0.62em] [&_[data-send]_span]:font-semibold",
  "[&_button:disabled]:bg-primary [&_button:disabled]:text-primary-foreground [&_button:disabled]:pointer-events-none",
  "[&>p]:px-0 [&>p]:pb-3 [&>p]:text-[clamp(0.9375rem,0.85rem+0.3vw,1.125rem)] [&>p]:leading-snug",
);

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
          size="large"
          invitation="Text me"
          shouldFocus={shouldFocus && copy === 0}
          isSignedIn={isSignedIn}
          className={PILL}
        />
      </div>
    </div>
  );
}
