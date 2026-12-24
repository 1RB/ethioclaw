"use client";

import { Trash2 } from "lucide-react";
import moment from "moment";
import { trpc } from "~/clients/trpc";
import { AlertDialog } from "~/components/core/confirm-dialog";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import type { MemoryRow as Memory } from "~/server/api/routers/trustclaw/getMemories.schema";

export function MemoryRow({ memory }: { memory: Memory }) {
  const utils = trpc.useUtils();
  const deleteMemory = trpc.assistant.deleteMemory.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => utils.trustclaw.getMemories.invalidate(),
  });

  const handleDelete = async () => {
    try {
      await deleteMemory.mutateAsync({ id: memory.id });
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <li className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0 py-1">
        <p className="text-sm break-words whitespace-pre-wrap">
          {memory.content}
        </p>
        <p className="text-muted-foreground mt-1 text-xs">
          {moment(memory.createdAt).format("MMM D, YYYY")}
        </p>
      </div>
      <AlertDialog
        trigger={
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-11 sm:size-9"
            aria-label="Forget this memory"
          >
            <Trash2 />
          </Button>
        }
        title="Forget this?"
        description="Your assistant won't be able to recall it in future conversations. This can't be undone."
        confirmLabel="Forget"
        onConfirm={handleDelete}
        isPending={deleteMemory.isPending}
      />
    </li>
  );
}
