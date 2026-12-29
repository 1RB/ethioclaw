"use client";

import { useState } from "react";
import { PanelDemoItem } from "./panel-demo-item";

const ITEMS = ["Passport", "Rain jacket", "Charger", "Tram tickets"] as const;

/** The app's panel. The ticks stay in this page. */
export function PanelDemo() {
  const [done, setDone] = useState<readonly string[]>(["Passport"]);

  const toggle = (item: string) =>
    setDone((current) =>
      current.includes(item)
        ? current.filter((other) => other !== item)
        : [...current, item],
    );

  return (
    <figure className="min-w-0">
      <figcaption className="text-muted-foreground text-row mb-3">
        Sample list. Tick something.
      </figcaption>
      <div className="border-border bg-card max-w-[14em] rounded-[1.25em] border p-[1em] text-[clamp(1.25rem,0.9rem+1.3vw,2.25rem)]">
        <h3 className="leading-tight tracking-[-0.03em]">
          <span aria-hidden className="mr-[0.35em]">
            🧳
          </span>
          Lisbon, 3 days
        </h3>
        <ul className="mt-[0.5em]">
          {ITEMS.map((item) => (
            <PanelDemoItem
              key={item}
              text={item}
              isDone={done.includes(item)}
              onToggle={() => toggle(item)}
            />
          ))}
        </ul>
      </div>
    </figure>
  );
}
