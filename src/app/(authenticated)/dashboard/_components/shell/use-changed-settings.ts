import { useEffect, useRef } from "react";
import { trpc } from "~/clients/trpc";
import type { ThreadItem } from "../conversation/contract";
import { useConversation } from "../conversation/store/use-conversation";

/** Older ones were there when the page was opened. */
const NEWEST = 6;

function findChanges(messages: ThreadItem[]): string | null {
  const calls = messages
    .slice(-NEWEST)
    .flatMap(({ parts }) =>
      parts.flatMap((part) =>
        part.type === "dynamic-tool" &&
        part.toolName === "change_settings" &&
        part.output?.changed === true
          ? [part.toolCallId]
          : [],
      ),
    );
  return calls.join(" ") || null;
}

/** The assistant can change its own name and more, and that has to show at once. */
export function useChangedSettings(): void {
  const utils = trpc.useUtils();
  const isLoading = useConversation((state) => state.isLoading);
  const changes = useConversation(({ messages }) => findChanges(messages));
  const previousRef = useRef({ isLoading, changes });

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { isLoading, changes };
    const isNews = changes !== null && changes !== previous.changes;
    if (previous.isLoading || !isNews) return;
    void utils.trustclaw.getInstance.invalidate();
    void utils.trustclaw.getTodayUsage.invalidate();
    void utils.assistant.getOverview.invalidate();
  }, [isLoading, changes, utils]);
}
