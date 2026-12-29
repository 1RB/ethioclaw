"use client";

import moment from "moment-timezone";
import { trpc } from "~/clients/trpc";
import { useHydrated } from "~/components/core/use-hydrated";
import { useMediaQuery } from "~/components/core/use-media-query";
import { cn } from "~/lib/utils";
import { getRunTime } from "../../automations/_components/get-run-time";
import { formatDay } from "../format-time";
import { getPanelFact } from "../today/get-panel-fact";
import { useClock } from "../today/use-clock";
import { useDisplayTimezone } from "../today/use-display-timezone";
import { TODAY_PATH } from "./screens";
import { useShell } from "./shell-context";

interface Note {
  rowId: string;
  title: string;
  detail: string;
  isUrgent?: boolean;
}

interface MarginNotesProps {
  /** Something stands in their place. */
  isHidden: boolean;
  /** Settings lies over the whole screen. */
  isCovered: boolean;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
}

/**
 * Beside the thread where there is room: the day and the time, large and
 * quiet, and up to three things that are true now. Each one opens Today at its
 * row.
 */
export function MarginNotes({
  isHidden,
  isCovered,
  dailyCheck,
}: MarginNotesProps) {
  const { openDoor } = useShell();
  const isHydrated = useHydrated();
  const now = useClock(moment().valueOf());
  const isShown = useMediaQuery("(min-width: 80rem)") && !isHidden;
  const options = {
    refetchOnWindowFocus: "always",
    refetchInterval: isShown ? 60_000 : false,
  } as const;
  const { data: overview } = trpc.assistant.getOverview.useQuery(
    undefined,
    options,
  );
  const { data: approvals = [] } = trpc.assistant.listApprovals.useQuery(
    undefined,
    options,
  );
  const { data: panels = [] } = trpc.assistant.listPanels.useQuery();
  const timezone = useDisplayTimezone(overview?.timezone ?? "UTC");
  if (!isHydrated) return null;

  const notes: Note[] = [];
  const approval = approvals.at(-1);
  if (approval) {
    notes.push({
      rowId: "waiting",
      title:
        approvals.length === 1
          ? approval.title
          : `${approvals.length} things wait for you`,
      detail:
        approvals.length === 1 ? "Waiting for you" : `First: ${approval.title}`,
      isUrgent: true,
    });
  }
  const job = overview?.nextJob;
  if (job?.nextRunAt) {
    const runAt = getRunTime(job.nextRunAt, dailyCheck);
    const time = moment.tz(runAt, timezone).format("h:mm A");
    notes.push({
      rowId: "later",
      title: job.kind === "brief" ? "Morning brief" : job.prompt,
      detail: `${formatDay(runAt, now, timezone)} ${dailyCheck ? `around ${time}` : time}`,
    });
  }
  const panel = panels.find(({ pinned }) => pinned);
  const fact = panel && getPanelFact(panel.blocks);
  if (panel && fact) {
    notes.push({
      rowId: `panel-${panel.id}`,
      title: panel.title,
      detail: fact,
    });
  }

  const local = moment.tz(now, timezone);

  return (
    <aside
      aria-label="Today at a glance"
      inert={isCovered}
      className={cn(
        "pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-[calc(50%-23rem)] grid-rows-[1fr_auto_1fr] justify-items-start pl-5 transition-[opacity,visibility] duration-200 xl:grid min-[90rem]:pl-13",
        isHidden && "invisible opacity-0",
      )}
    >
      <button
        type="button"
        onClick={() => openDoor(TODAY_PATH)}
        aria-label={`Open Today. It is ${local.format("dddd D MMMM, h:mm A")}`}
        className="text-clock focus-visible:ring-ring rounded-control text-foreground/85 hover:text-foreground pointer-events-auto row-start-2 px-3 text-left whitespace-nowrap transition-colors outline-none focus-visible:ring-2"
      >
        <span className="block">{local.format("ddd")}</span>
        <span className="block">{local.format("D MMM")}</span>
        <span className="block">{local.format("h:mm A")}</span>
      </button>
      <div className="row-start-3 flex w-full max-w-64 min-w-0 flex-col items-start pt-4">
        {notes.map(({ rowId, title, detail, isUrgent }) => (
          <button
            key={rowId}
            type="button"
            onClick={() => openDoor(TODAY_PATH, rowId)}
            className="text-detail text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-control pointer-events-auto min-h-11 max-w-full px-3 py-1.5 text-left transition-colors outline-none focus-visible:ring-2"
          >
            <span className="line-clamp-2 break-words">{title}</span>
            <span
              className={cn(
                "block truncate tabular-nums",
                isUrgent && "text-signal",
              )}
            >
              {detail}
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}
