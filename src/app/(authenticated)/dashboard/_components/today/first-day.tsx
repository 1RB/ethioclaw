"use client";

import { ListChecks, AlarmClock, Sunrise } from "lucide-react";
import { BriefSchedule } from "../../automations/_components/brief-schedule";
import { DoorSection } from "../shell/door-section";
import { Row } from "../shell/row";
import { usePrefill } from "../use-prefill";
import { BRIEF_ROW_ID } from "./get-task-row-id";

const OFFER =
  "text-row focus-visible:ring-ring rounded-control flex min-h-13 w-full items-center gap-3 text-left outline-none focus-visible:ring-2";
const ICON = "text-muted-foreground size-5 shrink-0";

/** Until there is something of their own here, what could be. */
export function FirstDay() {
  const prefill = usePrefill();

  return (
    <DoorSection title="It could be here for you">
      <button
        type="button"
        className={OFFER}
        onClick={() => prefill("Remind me to ")}
      >
        <AlarmClock aria-hidden className={ICON} />
        Remind me of something
      </button>
      <button
        type="button"
        className={OFFER}
        onClick={() => prefill("Keep a list for me: ")}
      >
        <ListChecks aria-hidden className={ICON} />
        Keep a list for me
      </button>
      <Row
        id={BRIEF_ROW_ID}
        title={
          <span className="flex items-center gap-3">
            <Sunrise aria-hidden className={ICON} />
            Send me a brief each morning
          </span>
        }
      >
        <BriefSchedule />
      </Row>
    </DoorSection>
  );
}
