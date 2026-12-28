"use client";

import { useEffect, useRef, useState } from "react";
import { FirstMessageField } from "~/components/account/first-message-field";
import { readFirstMessage } from "~/lib/first-message";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";
import { LandingFieldLink } from "./landing-field-link";
import { useIsSignedIn } from "./use-is-signed-in";

const DISABLED_SEND =
  "[&_button:disabled]:bg-primary [&_button:disabled]:text-primary-foreground [&_button:disabled]:pointer-events-none";

/** White at every hour, since it floats in a sky. */
const PILL = cn(
  "flex flex-col",
  styles.paper,
  "[&>div]:bg-popover [&>div]:rounded-[2rem] [&>div]:text-left [&>div]:shadow-[0_0_0_1px_var(--glass-line,var(--border)),0_14px_34px_-16px_rgb(24_64_130/0.3)] [&>div]:backdrop-filter-none",
  "[&_textarea]:text-[1em]! [&_textarea]:leading-[1.5] [&_textarea]:py-[0.93em] [&_textarea]:pl-7",
  "[&_button]:my-1.5 [&_button]:size-[3.25rem]",
  DISABLED_SEND,
  // What is about to be sent has the colour of the message in the headline
  "[&_textarea]:caret-sent [&_button]:transition-[background-color,scale] [&_button]:duration-250 [&_button:enabled]:bg-sent [&_button:enabled]:text-sent-foreground",
  "[&>p]:order-last [&>p]:px-0 [&>p]:pt-4 [&>p]:pb-0 [&>p]:text-sm [&>p]:text-[#1f2b3a] dark:[&>p]:text-[#f1f1f7] dark:[&>p]:[text-shadow:0_0_2px_rgb(50_25_50/0.9),0_0_6px_rgb(50_25_50/0.8),0_0_14px_rgb(50_25_50/0.7)]",
);

interface LandingFieldProps {
  className?: string;
}

/** The page has two of these. What is typed in one is in the other when it comes into view. */
export function LandingField({ className }: LandingFieldProps) {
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
        styles.field,
        "transition-opacity duration-150 [body:has(dialog[data-state=open])_&]:opacity-0",
        className,
      )}
    >
      <span aria-hidden className={styles.warmth} />
      <span aria-hidden className={styles.halo} />
      <noscript>
        <style>{"[data-landing-field]{display:none}"}</style>
        <LandingFieldLink />
      </noscript>
      <div
        data-landing-field
        className="relative text-[1.1875rem]"
        onClick={({ target }) => {
          if (!(target instanceof HTMLElement)) return;
          if (target.closest("button, a, textarea, p")) return;
          rootRef.current?.querySelector("textarea")?.focus();
        }}
      >
        <FirstMessageField
          key={copy}
          isSignedIn={isSignedIn}
          className={PILL}
        />
      </div>
    </div>
  );
}
