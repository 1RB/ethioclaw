"use client";

import { useEffect, useRef } from "react";
import { trpc } from "~/clients/trpc";
import { useConversation } from "../conversation/store/use-conversation";

/**
 * Today and the notes stand beside the thread, so what happens there has to show
 * at once: a request made or decided, a to-do raised, a reply that ended, also
 * one of a scheduled task. A door stays mounted, so opening it counts, too.
 */
export function useTodaySync(isShown: boolean): void {
  const utils = trpc.useUtils();
  const signature = useConversation(
    ({ isLoading, messages, run, pending, openSuggestionIds }) =>
      isLoading
        ? null
        : [
            run === null ? "idle" : "working",
            [...messages]
              .reverse()
              .find(({ role, isLive }) => role === "assistant" && !isLive)?.id,
            ...pending.map(({ id }) => id),
            ...openSuggestionIds,
          ].join(" "),
  );
  const previousRef = useRef({ signature, isShown });

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { signature, isShown };
    const isNews =
      previous.signature !== null && previous.signature !== signature;
    const isOpened = isShown && !previous.isShown;
    if (!isNews && !isOpened) return;
    void utils.assistant.getOverview.invalidate();
    void utils.assistant.listApprovals.invalidate();
    void utils.assistant.listPanels.invalidate();
    void utils.assistant.listChanges.invalidate();
    void utils.trustclaw.getCronJobs.invalidate();
  }, [isShown, signature, utils]);
}
