"use client";

import { useEffect, useState } from "react";
import { useConversation } from "../store/use-conversation";

/** Text that has stood still for this long is no sign of life any more. */
const PAUSE_MS = 1_500;

/** Whether words are arriving right now, which says enough by itself. */
export function useIsWriting(): boolean {
  const length = useConversation(({ messages, run }) => {
    const reply = messages[messages.length - 1];
    if (!run || reply?.id !== run.replyId) return 0;
    const last = reply.parts[reply.parts.length - 1];
    return last?.type === "text" && last.text.trim() !== ""
      ? last.text.length
      : 0;
  });
  const [pausedAt, setPausedAt] = useState(0);

  useEffect(() => {
    if (length === 0) return;
    const timer = setTimeout(() => setPausedAt(length), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [length]);

  return length > 0 && pausedAt !== length;
}
