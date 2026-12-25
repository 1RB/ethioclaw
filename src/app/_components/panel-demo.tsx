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
      <div className="border-border bg-card -ml-8 rounded-r-[1.25em] border py-[1.2em] pr-[1em] pl-[calc(2rem+0.3em)] text-[clamp(1.375rem,0.8rem+2.2vw,3.25rem)] md:-ml-14 md:pl-[4rem]">
        <h3 className="leading-tight tracking-[-0.03em]">
          <span aria-hidden className="mr-[0.35em]">
            🧳
          </span>
          Lisbon, 3 days
        </h3>
        <ul className="mt-[0.7em]">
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
      <figcaption className="text-muted-foreground mt-4 text-sm">
        Sample panel. Go ahead, tick something.
      </figcaption>
    </figure>
  );
}
