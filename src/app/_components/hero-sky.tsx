import type { ReactNode } from "react";
import { cn } from "~/lib/utils";
import styles from "./hero-sky.module.css";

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

/** The sky the page begins in: morning in the light theme, dusk in the dark one. */
export function HeroSky({ children }: { children: ReactNode }) {
  return (
    <div className={styles.hero}>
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
