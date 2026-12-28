"use client";

import {
  useEffect,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { Globe } from "lucide-react";
import { LogoImage } from "~/components/core/logo-image";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";

/** As long as it takes to sink in, see `duration-600` below. */
const SINK_MS = 650;

interface HeroAskProps {
  ask: { text: string; slug: string | null };
  /** Classes that say where it lies. */
  spot: string;
  /** Every text that may be in the field without being someone's own words. */
  examples: ReadonlySet<string>;
  className?: string;
}

/** One example. When it gets another text it sinks in, and comes up at its new spot. */
export function HeroAsk({ ask, spot, examples, className }: HeroAskProps) {
  const [shown, setShown] = useState({ ask, spot });
  const isSinking = shown.ask.text !== ask.text;

  useEffect(() => {
    if (!isSinking) return;
    const timer = setTimeout(() => setShown({ ask, spot }), SINK_MS);
    return () => clearTimeout(timer);
  }, [isSinking, ask, spot]);

  const { text, slug } = shown.ask;

  const putInField = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    const field = currentTarget
      .closest("section")
      ?.querySelector<HTMLTextAreaElement>("textarea");
    if (!field) return;
    field.focus({ preventScroll: true });
    const current = field.value.trim();
    // What someone wrote themselves stays
    if (current && !examples.has(current)) return;
    field.setRangeText(text, 0, field.value.length, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  };

  return (
    <li
      className={cn(styles.ask, shown.spot, className)}
      style={{ "--puff-x": `${(text.length * 37) % 100}%` } as CSSProperties}
    >
      <button
        // A new one, so that it comes up instead of jumping
        key={text}
        type="button"
        onClick={putInField}
        className={cn(
          styles.paper,
          "bg-popover focus-visible:ring-ring flex h-14 items-center gap-2.5 rounded-[1.4rem] rounded-br-md pr-4.5 pb-2.5 pl-4 text-base tracking-[-0.01em] whitespace-nowrap shadow-[0_10px_28px_-10px_rgb(20_40_80/0.4)] transition-[opacity,translate] duration-600 ease-out outline-none focus-visible:ring-2 focus-visible:ring-offset-2 starting:translate-y-4 starting:opacity-0",
          isSinking && "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        {slug ? (
          <LogoImage
            slug={slug}
            width={36}
            height={36}
            className="size-4.5 dark:invert-0"
          />
        ) : (
          <Globe aria-hidden className="size-4.5" />
        )}
        {text}
      </button>
      <span
        key={`${text}-puff`}
        aria-hidden
        className={cn(
          styles.puff,
          "transition-opacity duration-600 starting:opacity-0",
          isSinking && "opacity-0",
        )}
      />
    </li>
  );
}
