"use client";

import { useState } from "react";
import { MoreHorizontal, Pin, PinOff, RefreshCw, Trash2 } from "lucide-react";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { AlertDialog } from "~/components/core/confirm-dialog";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { useAskAssistant } from "../use-ask-assistant";

const ITEM = "h-11 w-full justify-start font-normal md:h-9";

interface PanelMenuProps {
  panel: RouterOutputs["assistant"]["listPanels"][number];
  onTogglePin: () => void;
}

export function PanelMenu({ panel, onTogglePin }: PanelMenuProps) {
  const { id, title, pinned, refreshPrompt } = panel;
  const [open, setOpen] = useState(false);
  const askAssistant = useAskAssistant();
  const utils = trpc.useUtils();
  const deletePanel = trpc.assistant.deletePanel.useMutation({
    onError: trpcToastOnError,
    onSuccess: async () => {
      await utils.assistant.listPanels.cancel();
      utils.assistant.listPanels.setData(undefined, (panels) =>
        panels?.filter((p) => p.id !== id),
      );
      void utils.assistant.listPanels.invalidate();
    },
  });

  const handleDelete = async () => {
    try {
      await deletePanel.mutateAsync({ id });
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Options for ${title}`}
          className="text-muted-foreground -mt-2 -mr-2 size-11 md:size-9"
        >
          <MoreHorizontal />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60 p-1">
        {refreshPrompt && (
          <>
            <Button
              variant="ghost"
              className={ITEM}
              onClick={() =>
                askAssistant({
                  text: `Refresh the panel "${title}": ${refreshPrompt}`,
                })
              }
            >
              <RefreshCw />
              Refresh
            </Button>
            <p className="text-muted-foreground max-h-24 overflow-y-auto px-3 pb-2 text-xs break-words">
              Sends: {refreshPrompt}
            </p>
          </>
        )}
        <Button
          variant="ghost"
          className={ITEM}
          onClick={() => {
            setOpen(false);
            onTogglePin();
          }}
        >
          {pinned ? <PinOff /> : <Pin />}
          {pinned ? "Unpin" : "Pin to top"}
        </Button>
        <AlertDialog
          trigger={
            <Button
              variant="ghost"
              className={`${ITEM} text-destructive hover:text-destructive`}
            >
              <Trash2 />
              Delete
            </Button>
          }
          title={`Delete ${title}?`}
          description="The panel and anything ticked in it will be removed. You can ask your assistant to build it again."
          confirmLabel="Delete"
          isPending={deletePanel.isPending}
          onConfirm={handleDelete}
        />
      </PopoverContent>
    </Popover>
  );
}
