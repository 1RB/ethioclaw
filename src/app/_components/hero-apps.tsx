"use client";

import { Fragment, useRef } from "react";
import { HeroApp } from "./hero-app";
import { useTurns } from "./use-turns";

/** One place in the sentence each, with names of about the same length. */
const PLACES = [
  [
    { slug: "gmail", name: "Gmail" },
    { slug: "notion", name: "Notion" },
    { slug: "asana", name: "Asana" },
  ],
  [
    { slug: "googlecalendar", name: "Calendar" },
    { slug: "hubspot", name: "HubSpot" },
    { slug: "todoist", name: "Todoist" },
  ],
  [
    { slug: "slack", name: "Slack" },
    { slug: "trello", name: "Trello" },
    { slug: "github", name: "GitHub" },
  ],
] as const;

/** Three apps in the sentence. They take turns with others, one place at a time. */
export function HeroApps() {
  const ref = useRef<HTMLSpanElement>(null);
  const turns = useTurns(ref, 3_200);

  return (
    <span ref={ref}>
      {PLACES.map((apps, place) => (
        <Fragment key={apps[0].slug}>
          <HeroApp
            apps={apps}
            shown={
              Math.floor((turns + PLACES.length - 1 - place) / PLACES.length) %
              apps.length
            }
            after={place < PLACES.length - 1 ? "," : undefined}
          />{" "}
        </Fragment>
      ))}
    </span>
  );
}
