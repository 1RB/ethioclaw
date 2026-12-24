"use client";

import { useConversation } from "../store/use-conversation";
import { isFresh } from "../store/thread-signals";

/** Reads a new reply to a screen reader once, when all of it is there. */
export function LiveAnnouncer() {
  const text = useConversation(({ messages }) => {
    const reply = messages[messages.length - 1];
    if (reply?.role !== "assistant" || reply.runStatus === "running") return "";
    if (!isFresh(reply.id)) return "";
    return reply.parts
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join("\n");
  });

  return (
    <div role="status" className="sr-only">
      {text}
    </div>
  );
}
