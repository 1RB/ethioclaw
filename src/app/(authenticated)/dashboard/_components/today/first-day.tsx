"use client";

import { ListChecks, AlarmClock, Sunrise } from "lucide-react";
import { BriefSchedule } from "../../automations/_components/brief-schedule";
import { DoorSection } from "../shell/door-section";
import { Row } from "../shell/row";
import { ROW_SURFACE } from "../shell/row-surface";
import { usePrefill } from "../use-prefill";
import { BRIEF_ROW_ID } from "./get-task-row-id";

const ICON = "text-muted-foreground size-5 shrink-0";

/** Until there is something of their own here, what to begin with. */
export function FirstDay() {
  const prefill = usePrefill();

  return (
    <DoorSection title="To get started">
      <button
        type="button"
        className={ROW_SURFACE}
        onClick={() => prefill("Remind me to ")}
      >
        <AlarmClock aria-hidden className={ICON} />
        Remind me of something
      </button>
      <button
        type="button"
        className={ROW_SURFACE}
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
