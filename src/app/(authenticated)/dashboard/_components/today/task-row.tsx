"use client";

import moment from "moment-timezone";
import { trpc, type RouterOutputs } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Switch } from "~/components/ui/switch";
import { cn } from "~/lib/utils";
import { BriefSchedule } from "../../automations/_components/brief-schedule";
import { formatSchedule } from "../../automations/_components/format-schedule";
import { getRunTime } from "../../automations/_components/get-run-time";
import { formatDay } from "../format-time";
import { Row } from "../shell/row";
import { useOpenRow } from "../shell/use-open-row";
import { lastingClient } from "../undo/lasting-client";
import { removeWithUndo } from "../undo/remove-with-undo";
import { usePrefill } from "../use-prefill";
import { getTaskRowId } from "./get-task-row-id";
import { TaskTitle } from "./task-title";

const MAX_QUOTED = 80;
/** Up to here the title of the open row says all of it. */
const MAX_TITLE = 200;

const shorten = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;

interface TaskRowProps {
  task: RouterOutputs["trustclaw"]["getCronJobs"]["items"][number];
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
  now: number;
  timezone: string;
}

export function TaskRow({ task, dailyCheck, now, timezone }: TaskRowProps) {
  const prefill = usePrefill();
  const utils = trpc.useUtils();
  const handleSettled = async () => {
    void utils.assistant.getBriefSchedule.invalidate();
    void utils.assistant.getOverview.invalidate();
    await utils.trustclaw.getCronJobs.invalidate();
  };
  const toggleTask = trpc.trustclaw.toggleCronJob.useMutation({
    onError: trpcToastOnError,
    onSuccess: handleSettled,
  });

  const isBrief = task.kind === "brief";
  const isLong =
    !isBrief && (task.prompt.length > MAX_TITLE || task.prompt.includes("\n"));
  const name = isBrief ? "Morning brief" : task.prompt;
  const isEnabled = toggleTask.isPending
    ? toggleTask.variables.enabled
    : task.enabled;
  const isElsewhere = task.timezone !== timezone;
  const runAt =
    isEnabled && task.nextRunAt && getRunTime(task.nextRunAt, dailyCheck);
  const schedule = formatSchedule(task.expression);

  const handleToggle = async (enabled: boolean) => {
    try {
      await toggleTask.mutateAsync({ jobId: task.id, enabled });
    } catch {
      // trpcToastOnError already told the user
    }
  };

  const handleDelete = () => {
    useOpenRow.setState({ openId: null });
    removeWithUndo({
      id: task.id,
      message: "Task deleted",
      commit: () =>
        lastingClient.trustclaw.deleteCronJob.mutate({ jobId: task.id }),
      onCommitted: () => void handleSettled(),
    });
  };

  return (
    <Row
      id={getTaskRowId(task)}
      title={
        <TaskTitle
          name={name}
          isLong={isLong}
          isOff={!isEnabled}
          hasFailed={task.lastError !== null}
          time={
            !isEnabled ? (
              "Off"
            ) : task.lockedAt ? (
              <span className="text-signal">Running now</span>
            ) : (
              runAt && (
                <>
                  {formatDay(runAt, now, timezone)} {dailyCheck && "around "}
                  {moment.tz(runAt, timezone).format("h:mm A")}
                </>
              )
            )
          }
        />
      }
    >
      <div className="space-y-3">
        {isBrief ? (
          <BriefSchedule />
        ) : (
          <>
            {isLong && (
              <p className="text-row max-h-60 overflow-y-auto break-words whitespace-pre-wrap">
                {task.prompt}
              </p>
            )}
            <label className="flex min-h-11 items-center justify-between gap-4">
              <span className="text-row">
                {schedule}
                {isElsewhere && ` (${task.timezone.replace(/_/g, " ")})`}
              </span>
              <Switch
                aria-label={`Run: ${shorten(name, 120)}`}
                checked={isEnabled}
                disabled={toggleTask.isPending}
                onCheckedChange={(next) => void handleToggle(next)}
              />
            </label>
          </>
        )}
        {task.lastError ? (
          <p className="text-destructive text-detail line-clamp-4 break-words">
            Last run failed: {task.lastError}
          </p>
        ) : (
          task.lastRunAt && (
            <p className="text-muted-foreground text-detail">
              Last ran{" "}
              {moment
                .tz(task.lastRunAt, timezone)
                .format("dddd D MMMM, h:mm A")}
            </p>
          )
        )}
        {/* The brief has its switch for this, and would only come back as off */}
        {!isBrief && (
          <div className="flex gap-2">
            {/* The assistant doesn't see those that are off */}
            {isEnabled && (
              <Button
                variant="outline"
                size="fit"
                onClick={() =>
                  prefill(
                    `Change “${shorten(task.prompt, MAX_QUOTED)}” (${schedule}) to `,
                  )
                }
              >
                Change…
              </Button>
            )}
            <Button
              variant="ghost"
              size="fit"
              className={cn(
                "text-destructive hover:text-destructive px-3",
                !isEnabled && "-ml-3",
              )}
              onClick={handleDelete}
            >
              Delete
            </Button>
          </div>
        )}
      </div>
    </Row>
  );
}
