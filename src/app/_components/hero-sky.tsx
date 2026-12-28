"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";

/** The hour that doesn't show waits until the page has what it needs. */
const OTHER_HOUR_MS = 2_500;

const HOURS = [styles.morning, styles.dusk];

const LAYERS = [
  styles.air,
  styles.below,
  styles.high,
  styles.sun,
  styles.glow,
  styles.clouds,
  styles.melt,
];

interface HeroSkyProps {
  /** Where the page begins, or where it ends and the footer lies in the clouds. */
  place?: "start" | "end";
  children: ReactNode;
}

/** The sky the page begins and ends in: morning in the light theme, dusk in the dark one. */
export function HeroSky({ place = "start", children }: HeroSkyProps) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), OTHER_HOUR_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={cn(
        styles.hero,
        isReady && styles.ready,
        place === "end" && styles.end,
      )}
    >
      {HOURS.map((hour) => (
        <div key={hour} aria-hidden className={cn(styles.sky, hour)}>
          {LAYERS.map((layer) => (
            <span key={layer} className={layer} />
          ))}
        </div>
      ))}
      {children}
    </div>
  );
}
