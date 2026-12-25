"use client";

import { useEffect } from "react";
import { useShell } from "../../shell/shell-context";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";

/** Everything counts as read once its end is on a screen that is being looked at. */
export function useMarkRead(isAtEnd: boolean): void {
  const { markRead } = useConversationActions();
  const { isThreadCovered } = useShell();
  const lastId = useConversation(({ messages }) => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const { id, delivery, runStatus } = messages[i] ?? {};
      if (id && !delivery && runStatus !== "running") return id;
    }
    return null;
  });

  useEffect(() => {
    if (!isAtEnd || isThreadCovered || !lastId) return;
    const mark = () => {
      if (document.visibilityState === "visible") markRead(lastId);
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [isAtEnd, isThreadCovered, lastId, markRead]);
}
