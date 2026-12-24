"use client";

import { X } from "lucide-react";
import { useConversation } from "../store/use-conversation";
import { finishHoldHint, useIsHoldHintDone } from "./use-hold-hint";

/** "Hold a message to react, reply or edit", once, after the first finished reply. */
export function HoldHint() {
  const isDone = useIsHoldHintDone();
  const hasReply = useConversation(({ messages }) =>
    messages.some(
      ({ role, runStatus }) => role === "assistant" && runStatus === "complete",
    ),
  );
  if (isDone || !hasReply) return null;

  return (
    <div className="text-muted-foreground text-detail flex w-full items-center justify-center pl-11 [@media(hover:hover)_and_(pointer:fine)]:hidden">
      <p>Hold a message to react, reply or edit</p>
      <button
        type="button"
        aria-label="Dismiss this hint"
        onClick={finishHoldHint}
        className="press focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
