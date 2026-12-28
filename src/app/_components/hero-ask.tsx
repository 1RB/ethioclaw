"use client";

import {
  useEffect,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import type { LucideIcon } from "lucide-react";
import { LogoImage } from "~/components/core/logo-image";
import { cn } from "~/lib/utils";
import { flyToField } from "./fly-to-field";
import styles from "./hero-sky.module.css";

/** How long its cloud stays empty after it went to the message field. */
const AWAY_MS = 900;

interface HeroAskProps {
  ask: {
    text: string;
    /** The slug of an app, or an icon for what needs none. */
    icon: string | LucideIcon;
    /** Classes that say where it lies. */
    spot: string;
  };
  /** Otherwise it is under the clouds. */
  isUp: boolean;
  /** Every text that may be in the field without being someone's own words. */
  examples: ReadonlySet<string>;
  className?: string;
}

/**
 * One example. It never leaves its spot and is never made anew, so that coming
 * up and sinking in are only movement: nothing loads and nothing jumps.
 */
export function HeroAsk({ ask, isUp, examples, className }: HeroAskProps) {
  const { text, icon: Icon, spot } = ask;
  const [isAway, setIsAway] = useState(false);

  useEffect(() => {
    if (!isAway) return;
    const timer = setTimeout(() => setIsAway(false), AWAY_MS);
    return () => clearTimeout(timer);
  }, [isAway]);

  const putInField = async ({
    currentTarget,
  }: MouseEvent<HTMLButtonElement>) => {
    const field = currentTarget
      .closest("section")
      ?.querySelector<HTMLTextAreaElement>("textarea");
    if (!field) return;
    // What someone wrote themselves stays
    const isTheirs = () => {
      const current = field.value.trim();
      return current !== "" && !examples.has(current);
    };
    field.focus({ preventScroll: true });
    if (isTheirs()) return;
    const flight = flyToField(currentTarget, field);
    setIsAway(true);
    await flight;
    if (isTheirs()) return;
    field.setRangeText(text, 0, field.value.length, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  };

  return (
    <li
      className={cn(styles.ask, spot, isUp && styles.up, className)}
      style={{ "--puff-x": `${(text.length * 37) % 100}%` } as CSSProperties}
    >
      <div
        className={styles.bob}
        style={{ "--bob-delay": `${-(text.length % 7)}s` } as CSSProperties}
      >
        <div className={styles.window}>
          <button
            type="button"
            onClick={(event) => void putInField(event)}
            className={cn(
              styles.paper,
              styles.pill,
              "bg-popover focus-visible:ring-ring flex h-14 items-center gap-2.5 rounded-[1.4rem] rounded-br-md pr-4.5 pb-2.5 pl-4 text-base tracking-[-0.01em] whitespace-nowrap shadow-[0_10px_28px_-10px_rgb(20_40_80/0.4)] outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
              isAway && styles.away,
            )}
          >
            {typeof Icon === "string" ? (
              <LogoImage
                slug={Icon}
                width={36}
                height={36}
                loading="eager"
                className="size-4.5 dark:invert-0"
              />
            ) : (
              <Icon aria-hidden className="size-4.5" />
            )}
            {text}
          </button>
        </div>
      </div>
      <span aria-hidden className={styles.puff} />
    </li>
  );
}
