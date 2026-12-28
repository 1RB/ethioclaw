"use client";

import { useRef } from "react";
import { Bell, Globe, Newspaper } from "lucide-react";
import { HeroAsk } from "./hero-ask";
import styles from "./hero-sky.module.css";
import { useTurns } from "./use-turns";

/**
 * Two examples for each part of the clouds, of which one is up at a time. Each
 * has a spot of its own, and whichever are up, none lies on another. They have
 * to make sense as the very first message to someone who knows nothing yet.
 */
const PLACES = [
  {
    className: "",
    asks: [
      {
        text: "What needs a reply today?",
        icon: "gmail",
        spot: "[--x:max(33%,7.3rem)] [--y:1.25rem] [--size:0.86] xl:[--x:14%] xl:[--y:3.5rem] xl:[--size:1]",
      },
      {
        text: "Plan a weekend in Lisbon",
        icon: Globe,
        spot: "[--x:min(68%,100%-7.8rem)] [--y:1.25rem] [--size:0.86] xl:[--x:12%] xl:[--y:7rem] xl:[--size:1.04]",
      },
    ],
  },
  {
    className: "",
    asks: [
      {
        text: "Remind me to call mom on Sunday",
        icon: Bell,
        spot: "[--x:min(65%,100%-9.6rem)] [--y:4.75rem] xl:[--x:37%] xl:[--y:1.5rem] xl:[--size:0.88]",
      },
      {
        text: "What does my week look like?",
        icon: "googlecalendar",
        spot: "[--x:max(36%,9.4rem)] [--y:4.75rem] xl:[--x:35%] xl:[--y:2.75rem] xl:[--size:0.92]",
      },
    ],
  },
  {
    className: "",
    asks: [
      {
        text: "Find me a flight to Rome in May",
        icon: Globe,
        spot: "[--x:max(39%,9.7rem)] [--y:8.75rem] xl:[--x:49%] xl:[--y:7rem] xl:[--size:1.06]",
      },
      {
        text: "Help me clean up my inbox",
        icon: "gmail",
        spot: "[--x:min(61%,100%-9.7rem)] [--y:8.75rem] xl:[--x:59%] xl:[--y:7.25rem] xl:[--size:1.02]",
      },
    ],
  },
  {
    className: "max-xl:hidden",
    asks: [
      {
        text: "Send me the news every morning",
        icon: Newspaper,
        spot: "[--x:66%] [--y:2.25rem] [--size:0.9]",
      },
      {
        text: "Turn my notes into a plan",
        icon: "notion",
        spot: "[--x:62%] [--y:1rem] [--size:0.86]",
      },
    ],
  },
  {
    className: "max-xl:hidden",
    asks: [
      {
        text: "Find time for the gym",
        icon: "googlecalendar",
        spot: "[--x:86%] [--y:5.25rem]",
      },
      {
        text: "Find me a cheaper phone plan",
        icon: Globe,
        spot: "[--x:88%] [--y:7.25rem]",
      },
    ],
  },
] as const;

const EXAMPLES = new Set<string>(
  PLACES.flatMap(({ asks }) => asks.map(({ text }) => text)),
);

/** Whose turn it is. Phones have the first three, so those never wait long. */
const ORDER = [1, 3, 0, 4, 2] as const;

/**
 * Things to text it, lying in the clouds. One after the other sinks in, and
 * another comes up close by. A tap puts one in the message field.
 */
export function HeroAsks() {
  const ref = useRef<HTMLUListElement>(null);
  const turns = useTurns(ref, 6_200);

  return (
    <ul ref={ref} aria-label="Examples" className={styles.asks}>
      {PLACES.flatMap(({ asks, className }, place) => {
        const position = ORDER.findIndex((at) => at === place);
        const taken = Math.floor(
          (turns + ORDER.length - 1 - position) / ORDER.length,
        );
        return asks.map((ask, index) => (
          <HeroAsk
            key={ask.text}
            ask={ask}
            isUp={taken % asks.length === index}
            examples={EXAMPLES}
            className={className}
          />
        ));
      })}
    </ul>
  );
}
