"use client";

import { Trash2 } from "lucide-react";
import moment from "moment-timezone";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Switch } from "~/components/ui/switch";
import { lastingClient } from "../../_components/undo/lasting-client";
import { removeWithUndo } from "../../_components/undo/remove-with-undo";
import { formatSchedule } from "./format-schedule";
import { getRunTime } from "./get-run-time";

type Task = RouterOutputs["trustclaw"]["getCronJobs"]["items"][number];

interface TaskRowProps {
  task: Task;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
}

export function TaskRow({ task, dailyCheck }: TaskRowProps) {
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

  const name = task.kind === "brief" ? "Morning brief" : task.prompt;
  const shortName = name.length > 120 ? `${name.slice(0, 120)}…` : name;
  const enabled = toggleTask.isPending
    ? toggleTask.variables.enabled
    : task.enabled;
  const isElsewhere = task.timezone !== moment.tz.guess();

  const handleToggle = async (next: boolean) => {
    try {
      await toggleTask.mutateAsync({ jobId: task.id, enabled: next });
    } catch {
      // trpcToastOnError already told the user
    }
  };

  const handleDelete = () =>
    removeWithUndo({
      id: task.id,
      message: "Task deleted",
      commit: () =>
        lastingClient.trustclaw.deleteCronJob.mutate({ jobId: task.id }),
      onCommitted: () => void handleSettled(),
    });

  return (
    <li className="flex items-start justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="text-row line-clamp-3 font-medium break-words">{name}</p>
        <p className="text-muted-foreground text-row mt-1">
          {formatSchedule(task.expression)}
          {isElsewhere && ` (${task.timezone.replace(/_/g, " ")})`}
        </p>
        {!enabled ? (
          <p className="text-muted-foreground text-row mt-0.5">Paused</p>
        ) : task.lockedAt ? (
          <p className="text-signal text-row mt-0.5">Running now</p>
        ) : task.nextRunAt ? (
          <p className="text-muted-foreground text-row mt-0.5">
            Next: {dailyCheck && "around "}
            {moment(getRunTime(task.nextRunAt, dailyCheck)).format(
              "ddd, MMM D, h:mm A",
            )}
            {isElsewhere && " your time"}
          </p>
        ) : null}
        {task.lastError && (
          <p className="text-destructive text-row mt-1 line-clamp-3 break-words">
            Last run failed: {task.lastError}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <Switch
          aria-label={`Run: ${shortName}`}
          className="relative after:absolute after:-inset-3.5"
          checked={enabled}
          disabled={toggleTask.isPending}
          onCheckedChange={(next) => void handleToggle(next)}
        />
        <Button
          variant="ghost"
          size="icon-touch"
          className="text-muted-foreground -mr-2"
          aria-label={`Delete: ${shortName}`}
          onClick={handleDelete}
        >
          <Trash2 className="size-4.5" />
        </Button>
      </div>
    </li>
  );
}
