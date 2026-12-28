"use client";

import { useRef } from "react";
import { cn } from "~/lib/utils";
import { HeroAsk } from "./hero-ask";
import styles from "./hero-sky.module.css";
import { useTurns } from "./use-turns";

const ASKS = [
  { text: "Move my 3pm to Thursday", slug: "googlecalendar" },
  { text: "Find the plumber's invoice", slug: "gmail" },
  { text: "Tell the team I'm running late", slug: "slack" },
  { text: "Reserve my book at the library", slug: null },
  { text: "Draft a reply to the landlord", slug: "gmail" },
  { text: "Tidy up my meeting notes", slug: "notion" },
  { text: "Find an hour with Sam", slug: "googlecalendar" },
  { text: "Which reviews wait for me?", slug: "github" },
  { text: "Check when my parcel arrives", slug: null },
  { text: "Sum up this morning's email", slug: "gmail" },
  { text: "What's on today?", slug: "googlecalendar" },
  { text: "Add lunch to my budget", slug: "googlesheets" },
] as const;

const EXAMPLES = new Set<string>(ASKS.map(({ text }) => text));

/**
 * Two spots for each, across the hero and down from the horizon. Whichever of
 * them are in use, none lies on another.
 */
const PLACES = [
  {
    spots: [
      "[--x:max(33%,7.3rem)] [--y:1.25rem] [--size:0.86] xl:[--x:14%] xl:[--y:3.5rem] xl:[--size:1]",
      "[--x:min(68%,100%-7.8rem)] [--y:1.25rem] [--size:0.86] xl:[--x:12%] xl:[--y:7rem] xl:[--size:1.04]",
    ],
  },
  {
    spots: [
      "[--x:min(65%,100%-9.4rem)] [--y:4.75rem] xl:[--x:37%] xl:[--y:1.5rem] xl:[--size:0.88]",
      "[--x:max(36%,9.4rem)] [--y:4.75rem] xl:[--x:35%] xl:[--y:2.75rem] xl:[--size:0.92]",
    ],
  },
  {
    spots: [
      "[--x:max(39%,9.7rem)] [--y:8.75rem] xl:[--x:49%] xl:[--y:7rem] xl:[--size:1.06]",
      "[--x:min(61%,100%-9.7rem)] [--y:8.75rem] xl:[--x:59%] xl:[--y:7.25rem] xl:[--size:1.02]",
    ],
  },
  {
    className: "max-xl:hidden",
    spots: [
      "[--x:66%] [--y:2.25rem] [--size:0.9]",
      "[--x:62%] [--y:1rem] [--size:0.86]",
    ],
  },
  {
    className: "max-xl:hidden",
    spots: ["[--x:86%] [--y:5.25rem]", "[--x:88%] [--y:7.25rem]"],
  },
] as const;

/** Whose turn it is. Phones have the first three, so those never wait long. */
const ORDER = [1, 3, 0, 4, 2] as const;

/**
 * Things to text it, lying in the clouds. One after the other sinks in, and
 * another comes up somewhere else. A tap puts one in the message field.
 */
export function HeroAsks() {
  const ref = useRef<HTMLUListElement>(null);
  const turns = useTurns(ref, 4_900);

  return (
    <ul ref={ref} aria-label="Examples" className={styles.asks}>
      {PLACES.map((place, index) => {
        const position = ORDER.findIndex((at) => at === index);
        const round = Math.floor(
          (turns + ORDER.length - 1 - position) / ORDER.length,
        );
        const next =
          round === 0 ? index : (ORDER.length * round + position) % ASKS.length;
        return (
          <HeroAsk
            key={index}
            ask={ASKS[next]!}
            spot={place.spots[round % place.spots.length]!}
            examples={EXAMPLES}
            className={cn("className" in place && place.className)}
          />
        );
      })}
    </ul>
  );
}
