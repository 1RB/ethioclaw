"use client";

import type { ThreadQuote } from "~/server/api/routers/conversation/thread-message";
import { useConversationActions } from "../store/use-conversation-actions";

/** The two lines a message replies to. A tap goes there. */
export function MessageQuote({ quote }: { quote: ThreadQuote }) {
  const { jumpTo } = useConversationActions();
  const { id, bubbleKey, approvalId, excerpt, deleted } = quote;
  const text = "line-clamp-2 [overflow-wrap:anywhere] break-words";
  const box =
    "border-bubble-me-foreground/40 text-detail mb-1.5 block w-full border-l-2 pl-2.5 text-left opacity-75";

  if (deleted) {
    return (
      <p className={box}>
        <span className={text}>Message deleted</span>
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={() =>
        void jumpTo({
          messageId: id,
          bubbleKey,
          approvalId: approvalId ?? undefined,
        })
      }
      className={`${box} focus-visible:ring-ring relative rounded-r-sm outline-none after:absolute after:-inset-x-2 after:-inset-y-1.5 focus-visible:ring-2`}
    >
      <span className="sr-only">In reply to: </span>
      <span className={text}>{excerpt}</span>
    </button>
  );
}
