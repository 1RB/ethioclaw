import type { RouterOutputs } from "~/clients/trpc";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { TimezoneOffer } from "../../settings/_components/timezone-offer";
import { Changes } from "./changes";
import { FirstDay } from "./first-day";
import { Kept } from "./kept";
import { Later } from "./later";
import { SectionError } from "./section-error";
import { ToDoList } from "./to-do-list";
import { Waiting } from "./waiting";

interface TodayContentProps {
  /** Null if it couldn't be loaded. */
  overview: RouterOutputs["assistant"]["getOverview"] | null;
  onRetry: () => void;
  dailyCheck: string | null;
  now: number;
  timezone: string;
  /** Null until that is known. */
  isFirstDay: boolean | null;
}

/** A part with nothing to show isn't there, and each one loads and fails alone. */
export function TodayContent({
  overview,
  onRetry,
  dailyCheck,
  now,
  timezone,
  isFirstDay,
}: TodayContentProps) {
  return (
    <div className="space-y-9 *:empty:hidden">
      {!overview && (
        <SectionError
          message="Your brief and suggestions couldn't be loaded."
          onRetry={onRetry}
        />
      )}
      {overview && (
        <div>
          <TimezoneOffer savedTimezone={overview.timezone} />
        </div>
      )}
      <ErrorBoundary>
        <Waiting now={now} timezone={timezone} />
      </ErrorBoundary>
      {isFirstDay === false && (
        <Later dailyCheck={dailyCheck} now={now} timezone={timezone} />
      )}
      <Kept now={now} />
      {overview && <ToDoList suggestions={overview.suggestions} />}
      {isFirstDay && <FirstDay />}
      <Changes now={now} timezone={timezone} />
    </div>
  );
}
