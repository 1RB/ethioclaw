"use client";

import { Square } from "lucide-react";
import { useConversationActions } from "../store/use-conversation-actions";

/** Always in the same place at the end of the thread while something runs. */
export function StopButton() {
  const { stop } = useConversationActions();

  return (
    <button
      type="button"
      aria-label="Stop"
      title="Stop"
      onClick={() => void stop()}
      className="press group focus-visible:ring-ring flex size-11 items-center justify-center rounded-full transition-opacity duration-150 outline-none focus-visible:ring-2 starting:opacity-0"
    >
      <span className="border-input text-foreground group-hover:bg-accent flex size-8 items-center justify-center rounded-full border transition-colors">
        <Square className="size-3 fill-current" />
      </span>
    </button>
  );
}
