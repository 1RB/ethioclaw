"use client";

import { useEffect, useState } from "react";
import { cn } from "~/lib/utils";
import type { ThreadItem } from "../contract";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";

/** What goes well is over before this, and says nothing. */
const QUIET_MS = 1_000;

const LINE =
  "text-label text-muted-foreground flex items-center justify-end gap-1 px-1 pt-1";
const BUTTON =
  "press focus-visible:ring-ring relative rounded-sm outline-none after:absolute after:-inset-x-2 after:-inset-y-3.5 focus-visible:ring-2";

interface MessageStatusProps {
  message: ThreadItem;
  /** Nothing came after it. */
  isLast: boolean;
}

/** How far one of the user's messages got, under its bubble. */
export function MessageStatus({ message, isLast }: MessageStatusProps) {
  const { id, delivery, unanswered, edited } = message;
  const { resend, answer } = useConversationActions();
  const isWorking = useConversation(({ run }) => run !== null);

  const isUnderWay = delivery === "sending" || delivery === "sent";
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!isUnderWay) return;
    const timer = setTimeout(() => setIsSlow(true), QUIET_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isUnderWay]);

  if (delivery === "failed" || delivery === "held_back") {
    return (
      <p className={LINE} role="status">
        <button
          type="button"
          onClick={() => resend(id)}
          className={`${BUTTON} ${delivery === "failed" ? "text-destructive" : ""}`}
        >
          {delivery === "failed"
            ? "Not sent. Tap to try again"
            : "Not sent. Tap to send"}
        </button>
      </p>
    );
  }
  if (unanswered) {
    return (
      <p className={LINE}>
        Stopped.
        <button
          type="button"
          onClick={() => void answer(id)}
          className={`${BUTTON} text-foreground underline underline-offset-2`}
        >
          Answer this
        </button>
      </p>
    );
  }

  const progress =
    !isLast || isWorking
      ? null
      : delivery === "offline"
        ? "Sends when you're online"
        : isSlow && isUnderWay
          ? delivery === "sent"
            ? "Sent"
            : "Sending…"
          : null;
  if (!edited && !progress) return null;
  // It lies beside the place of the dots, so nothing makes way for it
  const isBeside = !edited && isUnderWay;
  return (
    <p
      className={cn(
        LINE,
        isBeside && "animate-pane-in absolute top-full right-0",
      )}
    >
      {edited && (
        <button
          type="button"
          onClick={() =>
            useComposerUi.setState({
              sheet: {
                type: "versions",
                target: { messageId: id, bubbleKey: "" },
              },
            })
          }
          className={BUTTON}
        >
          Edited
        </button>
      )}
      {edited && progress && <span aria-hidden>·</span>}
      {progress && <span role="status">{progress}</span>}
    </p>
  );
}
