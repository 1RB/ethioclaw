"use client";

import moment from "moment";
import { Button } from "~/components/ui/button";
import { API_KEY_PATH } from "../../../settings/_components/settings-pages";
import { useShell } from "../../shell/shell-context";
import type { ReachedLimit } from "../store/use-daily-limit";
import { SunArc } from "./sun-arc";
import { useTimeLeft } from "./use-time-left";

const DAY_MS = moment.duration(1, "day").asMilliseconds();

function format(left: moment.Duration): string {
  const hours = Math.floor(left.asHours());
  return hours > 0
    ? `${hours} h ${left.minutes()} min`
    : `${left.minutes()} min ${left.seconds()} s`;
}

const KEY_PROBLEMS = {
  refused: "Claude didn't accept your own API key.",
  no_credit: "Your own API key has no credit left or reached its spending limit.",
};

interface LimitCardProps {
  limit: ReachedLimit;
  /** Words wait in the field that this stands in for. */
  hasDraft: boolean;
  /** With a file that isn't uploaded yet, which only this page has. */
  isUploading: boolean;
}

/** In place of the message field, from when the day's limit is reached until it starts again. */
export function LimitCard({ limit, hasDraft, isUploading }: LimitCardProps) {
  const left = useTimeLeft(limit.startsAgainAt);
  const { openPage } = useShell();
  const { ownKey } = limit;
  const keyProblem = ownKey && ownKey !== "works" ? KEY_PROBLEMS[ownKey] : null;

  return (
    <section
      aria-label="Today's limit"
      className="glass rounded-field pointer-events-auto flex flex-col items-center px-5 pt-5 pb-4 text-center transition-opacity duration-300 starting:opacity-0"
    >
      <SunArc progress={1 - Math.min(left.asMilliseconds() / DAY_MS, 1)} />
      {/* The sentence below says when, so nothing has to be read out each second */}
      <p
        aria-hidden
        className="mt-1 text-2xl font-semibold tracking-tight tabular-nums"
      >
        {format(left)}
      </p>
      <p role="status" className="text-row mt-1 text-balance">
        {limit.reached === "user"
          ? "You've reached today's limit."
          : "The service is full for today. It isn't anything you did."}{" "}
        It starts again {limit.startsAgain}.
      </p>
      <p className="text-muted-foreground text-detail mt-1.5 text-balance">
        {isUploading
          ? "Leave this page open until your files are uploaded. "
          : hasDraft && "Your draft is kept. "}
        {limit.reached === "user" &&
          limit.goesUpOn &&
          `Your limit goes up on ${limit.goesUpOn}. `}
        {keyProblem ?? "Pro, with higher limits, is coming soon."}
      </p>
      <Button
        variant="outline"
        size="fit"
        className="mt-3"
        onClick={() => openPage(API_KEY_PATH)}
      >
        {keyProblem ? "Check your API key" : "Go on with your own API key"}
      </Button>
    </section>
  );
}
