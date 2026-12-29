"use client";

import { Trash2 } from "lucide-react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { lastingClient } from "../../_components/undo/lasting-client";
import { removeWithUndo } from "../../_components/undo/remove-with-undo";
import type { MemoryRow as Memory } from "~/server/api/routers/trustclaw/getMemories.schema";
import { formatMemoryDate } from "./format-memory-date";

export function MemoryRow({ memory }: { memory: Memory }) {
  const utils = trpc.useUtils();

  const handleDelete = () =>
    removeWithUndo({
      id: memory.id,
      message: "Memory deleted",
      commit: () =>
        lastingClient.assistant.deleteMemory.mutate({ id: memory.id }),
      onCommitted: () => void utils.trustclaw.getMemories.invalidate(),
    });

  return (
    <li className="flex items-start justify-between gap-3 px-4 py-2.5">
      <div className="min-w-0 py-1">
        <p className="text-row break-words whitespace-pre-wrap">
          {memory.content}
        </p>
        <p className="text-muted-foreground text-detail mt-1">
          {formatMemoryDate(memory.createdAt)}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon-touch"
        className="text-muted-foreground -mr-2"
        aria-label="Delete this memory"
        onClick={handleDelete}
      >
        <Trash2 className="size-4.5" />
      </Button>
    </li>
  );
}
