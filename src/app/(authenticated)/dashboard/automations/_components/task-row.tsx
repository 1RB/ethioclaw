"use client";

import { Trash2 } from "lucide-react";
import moment from "moment-timezone";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { AlertDialog } from "~/components/core/confirm-dialog";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Switch } from "~/components/ui/switch";
import { formatSchedule } from "./format-schedule";

type Task = RouterOutputs["trustclaw"]["getCronJobs"]["items"][number];

export function TaskRow({ task }: { task: Task }) {
  const utils = trpc.useUtils();
  const handleSettled = async () => {
    void utils.assistant.getBriefSchedule.invalidate();
    void utils.assistant.getHome.invalidate();
    await utils.trustclaw.getCronJobs.invalidate();
  };
  const toggleTask = trpc.trustclaw.toggleCronJob.useMutation({
    onError: trpcToastOnError,
    onSuccess: handleSettled,
  });
  const deleteTask = trpc.trustclaw.deleteCronJob.useMutation({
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

  const handleDelete = async () => {
    try {
      await deleteTask.mutateAsync({ jobId: task.id });
      showSuccessToast("Task deleted");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <li className="flex items-start justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="line-clamp-3 text-sm font-medium break-words">{name}</p>
        <p className="text-muted-foreground mt-1 text-sm">
          {formatSchedule(task.expression)}
          {isElsewhere && ` (${task.timezone.replace(/_/g, " ")})`}
        </p>
        {!enabled ? (
          <p className="text-muted-foreground mt-0.5 text-sm">Paused</p>
        ) : task.lockedAt ? (
          <p className="text-signal mt-0.5 text-sm">Running now</p>
        ) : task.nextRunAt ? (
          <p className="text-muted-foreground mt-0.5 text-sm">
            Next: {moment(task.nextRunAt).format("ddd, MMM D, h:mm A")}
            {isElsewhere && " your time"}
          </p>
        ) : null}
        {task.lastError && (
          <p className="text-destructive mt-1 line-clamp-3 text-sm break-words">
            Last run failed: {task.lastError}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <Switch
          aria-label={`Run: ${shortName}`}
          className="relative after:absolute after:-inset-3"
          checked={enabled}
          disabled={toggleTask.isPending}
          onCheckedChange={(next) => void handleToggle(next)}
        />
        <AlertDialog
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground size-11 sm:size-9"
              aria-label={`Delete: ${shortName}`}
            >
              <Trash2 />
            </Button>
          }
          title="Delete this task?"
          description={`"${shortName}" will stop running. This can't be undone.`}
          confirmLabel="Delete"
          onConfirm={handleDelete}
          isPending={deleteTask.isPending}
        />
      </div>
    </li>
  );
}
