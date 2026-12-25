"use client";

import { useEffect, useRef } from "react";
import { trpc } from "~/clients/trpc";
import { useConversation } from "../conversation/store/use-conversation";

/**
 * Info is open beside the thread, so what happens there has to show here at
 * once: a request made or decided, a to-do raised, a reply that ended.
 */
export function useInfoSync() {
  const utils = trpc.useUtils();
  const signature = useConversation(({ run, pending, openSuggestionIds }) =>
    [
      run === null ? "idle" : "working",
      ...pending.map(({ id }) => id),
      ...openSuggestionIds,
    ].join(" "),
  );
  const previousRef = useRef(signature);

  useEffect(() => {
    if (previousRef.current === signature) return;
    previousRef.current = signature;
    void utils.assistant.getOverview.invalidate();
    void utils.assistant.listApprovals.invalidate();
    void utils.assistant.listPanels.invalidate();
  }, [signature, utils]);
}
