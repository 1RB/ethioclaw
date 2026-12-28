"use client";

import moment from "moment-timezone";
import { trpc } from "~/clients/trpc";
import { cn } from "~/lib/utils";
import { formatDay } from "../format-time";
import { DoorLink } from "../shell/door-link";
import { DoorSection } from "../shell/door-section";
import { TODAY_PATH } from "../shell/screens";
import { useIsShown } from "../use-is-shown";
import { SectionError } from "./section-error";
import { useShowInThread } from "./use-show-in-thread";

const MAX_SHOWN = 5;

const NOTES = {
  done: null,
  failed: null,
  uncertain: "It may have gone through",
} as const;

interface ChangesProps {
  now: number;
  timezone: string;
}

/** The latest things it changed in the world, each one where it was asked for. */
export function Changes({ now, timezone }: ChangesProps) {
  const show = useShowInThread();
  const { data, error, refetch } = trpc.assistant.listChanges.useQuery(
    undefined,
    { enabled: useIsShown(TODAY_PATH) },
  );

  if (!data) {
    return error ? (
      <SectionError
        message="What it changed couldn't be loaded."
        onRetry={() => void refetch()}
      />
    ) : null;
  }
  if (data.length === 0) return null;

  return (
    <DoorSection title="Changed for you">
      <ul>
        {data.slice(0, MAX_SHOWN).map(({ id, text, state, messageId, at }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => show(messageId)}
              className="focus-visible:ring-ring rounded-control flex min-h-13 w-full items-baseline gap-3 py-2.5 text-left outline-none focus-visible:ring-2"
            >
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "text-row line-clamp-2 break-words",
                    state === "failed" && "text-destructive",
                  )}
                >
                  {text}
                </span>
                {NOTES[state] && (
                  <span className="text-muted-foreground text-detail block">
                    {NOTES[state]}
                  </span>
                )}
              </span>
              <time
                dateTime={moment(at).toISOString()}
                className="text-muted-foreground text-detail shrink-0 tabular-nums"
              >
                {formatDay(at, now, timezone) === "Today"
                  ? moment.tz(at, timezone).format("h:mm A")
                  : formatDay(at, now, timezone)}
              </time>
            </button>
          </li>
        ))}
      </ul>
      <DoorLink href="/dashboard/activity">Everything it did</DoorLink>
    </DoorSection>
  );
}
