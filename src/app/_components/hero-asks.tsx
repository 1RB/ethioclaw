"use client";

import type { CSSProperties, MouseEvent } from "react";
import { Globe } from "lucide-react";
import { LogoImage } from "~/components/core/logo-image";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";

/** `place` is where it lies: across the hero, and down from the horizon. */
const ASKS = [
  {
    text: "Move my 3pm to Thursday",
    slug: "googlecalendar",
    place:
      "[--x:max(33%,7.3rem)] [--y:1.25rem] [--size:0.86] xl:[--x:14%] xl:[--y:3.5rem] xl:[--size:1]",
    puff: "12%",
  },
  {
    text: "Find the plumber's invoice",
    slug: "gmail",
    place:
      "[--x:min(65%,100%-8.7rem)] [--y:4.75rem] xl:[--x:37%] xl:[--y:1.5rem] xl:[--size:0.88]",
    puff: "46%",
  },
  {
    text: "Tell the team I'm running late",
    slug: "slack",
    place:
      "[--x:max(39%,9.6rem)] [--y:8.75rem] xl:[--x:49%] xl:[--y:7rem] xl:[--size:1.06]",
    puff: "70%",
  },
  {
    text: "Reserve my book at the library",
    slug: null,
    place: "max-xl:hidden [--x:66%] [--y:2.25rem] [--size:0.9]",
    puff: "28%",
  },
  {
    text: "Draft a reply to the landlord",
    slug: "gmail",
    place: "max-xl:hidden [--x:86%] [--y:5.25rem]",
    puff: "88%",
  },
] as const;

const EXAMPLES = new Set<string>(["", ...ASKS.map(({ text }) => text)]);

function putInField({ currentTarget }: MouseEvent<HTMLButtonElement>) {
  const field = currentTarget
    .closest("section")
    ?.querySelector<HTMLTextAreaElement>("textarea");
  if (!field) return;
  // What someone wrote themselves stays
  if (EXAMPLES.has(field.value.trim())) {
    field.focus({ preventScroll: true });
    field.setRangeText(
      currentTarget.textContent ?? "",
      0,
      field.value.length,
      "end",
    );
    field.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  field.focus({ preventScroll: true });
}

/** Things to text it, lying in the clouds. A tap puts one in the message field. */
export function HeroAsks() {
  return (
    <ul aria-label="Examples" className={styles.asks}>
      {ASKS.map(({ text, slug, place, puff }) => (
        <li
          key={text}
          className={cn(styles.ask, place)}
          style={{ "--puff-x": puff } as CSSProperties}
        >
          <button
            type="button"
            onClick={putInField}
            className={cn(
              styles.paper,
              "press bg-popover focus-visible:ring-ring flex h-14 items-center gap-2.5 rounded-[1.4rem] rounded-br-md pr-4.5 pb-2.5 pl-4 text-base tracking-[-0.01em] whitespace-nowrap shadow-[0_10px_28px_-10px_rgb(20_40_80/0.4)] outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
            )}
          >
            {slug ? (
              <LogoImage
                slug={slug}
                width={36}
                height={36}
                className="size-4.5"
              />
            ) : (
              <Globe aria-hidden className="size-4.5" />
            )}
            {text}
          </button>
          <span aria-hidden className={styles.puff} />
        </li>
      ))}
    </ul>
  );
}
