"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useConversationActions } from "../conversation/store/use-conversation-actions";
import { THREAD_PATH } from "../shell/screens";
import { useShell } from "../shell/shell-context";

/** Shows a request where it was made, with the conversation around it. */
export function useReviewCard() {
  const router = useRouter();
  const { jumpTo } = useConversationActions();
  const { isThreadCovered } = useShell();

  return useCallback(
    (approvalId: string, messageId: string) => {
      if (isThreadCovered) router.push(THREAD_PATH);
      void jumpTo({ messageId, bubbleKey: "", approvalId });
    },
    [isThreadCovered, jumpTo, router],
  );
}
