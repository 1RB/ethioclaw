"use client";

import { useState } from "react";
import { MoreHorizontal, Pin, PinOff, RefreshCw, Trash2 } from "lucide-react";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { lastingClient } from "../undo/lasting-client";
import { removeWithUndo } from "../undo/remove-with-undo";
import { useAskAssistant } from "../use-ask-assistant";

const ITEM = "w-full justify-start font-normal";

interface PanelMenuProps {
  panel: RouterOutputs["assistant"]["listPanels"][number];
  onTogglePin: () => void;
}

export function PanelMenu({ panel, onTogglePin }: PanelMenuProps) {
  const { id, title, pinned, refreshPrompt } = panel;
  const [open, setOpen] = useState(false);
  const askAssistant = useAskAssistant();
  const utils = trpc.useUtils();

  const handleRefresh = () => {
    setOpen(false);
    askAssistant({
      text: `Refresh ${title}`,
      action: { type: "panel_refresh", id },
    });
  };

  const handleDelete = () => {
    setOpen(false);
    removeWithUndo({
      id,
      message: "Panel deleted",
      commit: () => lastingClient.assistant.deletePanel.mutate({ id }),
      onCommitted: () => void utils.assistant.listPanels.invalidate(),
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-touch"
          aria-label={`Options for ${title}`}
          className="text-muted-foreground -mt-2.5 -mr-2.5"
        >
          <MoreHorizontal />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="rounded-control w-64 p-1">
        {refreshPrompt && (
          <>
            <Button
              variant="ghost"
              size="fit"
              className={ITEM}
              onClick={handleRefresh}
            >
              <RefreshCw />
              Refresh
            </Button>
            <p className="text-muted-foreground text-detail max-h-24 overflow-y-auto px-3 pb-2 break-words">
              Sends: {refreshPrompt}
            </p>
          </>
        )}
        <Button
          variant="ghost"
          size="fit"
          className={ITEM}
          onClick={() => {
            setOpen(false);
            onTogglePin();
          }}
        >
          {pinned ? <PinOff /> : <Pin />}
          {pinned ? "Don't keep on top" : "Keep on top"}
        </Button>
        <Button
          variant="ghost"
          size="fit"
          className={`${ITEM} text-destructive hover:text-destructive`}
          onClick={handleDelete}
        >
          <Trash2 />
          Delete
        </Button>
      </PopoverContent>
    </Popover>
  );
}
