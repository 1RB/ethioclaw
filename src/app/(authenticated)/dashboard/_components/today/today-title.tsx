"use client";

import moment from "moment-timezone";
import { ChevronDown } from "lucide-react";
import { trpc, type RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { cn } from "~/lib/utils";
import { BriefSections } from "../brief/brief-sections";
import { isToday } from "../format-time";
import { useOpenRow } from "../shell/use-open-row";
import { useAskAssistant } from "../use-ask-assistant";

const LONG_TITLE = 90;
const ROW_ID = "brief";

interface TodayTitleProps {
  brief: RouterOutputs["assistant"]["getOverview"]["brief"];
  now: number;
  timezone: string;
  /** Null until that is known. */
  isFirstDay: boolean | null;
}

/** The date, and the one thing to know about it: from the brief, or what waits. */
export function TodayTitle({
  brief,
  now,
  timezone,
  isFirstDay,
}: TodayTitleProps) {
  const askAssistant = useAskAssistant();
  const { data: approvals } = trpc.assistant.listApprovals.useQuery();
  const isOpen = useOpenRow(({ openId }) => openId === ROW_ID);
  const waiting = approvals?.length;
  const isCurrent = brief !== null && isToday(brief.createdAt, now, timezone);
  const title = isCurrent
    ? brief.headline
    : waiting === undefined
      ? "Today"
      : waiting === 0
        ? "Nothing waits for you."
        : waiting === 1
          ? "1 thing waits for you."
          : `${waiting} things wait for you.`;
  const madeAt = brief && moment.tz(brief.createdAt, timezone);

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={() => useOpenRow.getState().toggle(ROW_ID)}
    >
      <p className="text-muted-foreground text-row">
        {moment.tz(now, timezone).format("dddd D MMMM")}
      </p>
      <h1
        className={cn(
          "text-page-title mt-1 text-pretty break-words",
          title.length > LONG_TITLE && "text-[1.375rem] leading-7",
        )}
      >
        {title}
      </h1>
      <div className="mt-2 -ml-2 flex flex-wrap items-center empty:hidden">
        {brief && madeAt && (
          <CollapsibleTrigger className="group text-muted-foreground hover:text-foreground focus-visible:ring-ring text-detail rounded-control flex min-h-11 items-center gap-1 px-2 transition-colors outline-none focus-visible:ring-2">
            {isOpen
              ? "Close the brief"
              : `Read the brief from ${madeAt.format(isCurrent ? "h:mm A" : "dddd D MMMM")}`}
            <ChevronDown
              aria-hidden
              className="size-3.5 transition-[rotate] duration-160 group-data-[state=open]:rotate-180"
            />
          </CollapsibleTrigger>
        )}
        {!isCurrent && isFirstDay === false && (
          <Button
            variant="ghost"
            size="fit"
            className="text-detail px-2"
            onClick={() =>
              askAssistant({ text: "Catch me up", action: { type: "brief" } })
            }
          >
            Catch me up
          </Button>
        )}
      </div>
      {brief && (
        <CollapsibleContent className="raised rounded-panel @container mt-2 px-4 py-1 transition-opacity duration-160 starting:opacity-0">
          {!isCurrent && (
            <p className="text-row pt-3 font-medium break-words">
              {brief.headline}
            </p>
          )}
          <BriefSections sections={brief.sections} />
        </CollapsibleContent>
      )}
    </Collapsible>
  );
}
