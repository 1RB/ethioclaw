"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useConversation } from "../store/use-conversation";
import { finishHoldHint, useIsHoldHintDone } from "./use-hold-hint";

/** So it never comes and goes between two things that happen. */
const QUIET_MS = 1_000;

let wasShown = false;

/**
 * "Hold a message to react, reply or edit", once. The first answer stands on its
 * own. It lies in the free line below the messages, so nothing moves for it.
 */
export function HoldHint() {
  const isDone = useIsHoldHintDone();
  const lastId = useConversation(({ messages }) => {
    const last = messages[messages.length - 1];
    const isAnswered =
      last?.role === "assistant" &&
      last.runStatus === "complete" &&
      messages.filter(({ role }) => role === "user").length > 1;
    return isAnswered ? last.id : null;
  });
  const [shownFor, setShownFor] = useState<string | null>(null);
  useEffect(() => {
    if (isDone || !lastId || wasShown) return;
    const timer = setTimeout(() => {
      wasShown = true;
      setShownFor(lastId);
    }, QUIET_MS);
    return () => clearTimeout(timer);
  }, [isDone, lastId]);
  if (isDone || !lastId || shownFor !== lastId) return null;

  return (
    <div className="text-muted-foreground text-detail animate-pane-in absolute inset-x-0 bottom-0 flex h-[2.125rem] items-center justify-center pl-11 [@media(hover:hover)_and_(pointer:fine)]:hidden">
      <p className="truncate">Hold a message to react, reply or edit</p>
      <button
        type="button"
        aria-label="Dismiss this hint"
        onClick={finishHoldHint}
        className="press focus-visible:ring-ring -my-1.5 flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
