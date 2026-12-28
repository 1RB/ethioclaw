"use client";

import { useCallback } from "react";
import { useConversationActions } from "../conversation/store/use-conversation-actions";
import { useShell } from "../shell/shell-context";

/** Shows a request where it was made, with the conversation around it. Without one, only the message. */
export function useShowInThread() {
  const { jumpTo } = useConversationActions();
  const { closeAll, isThreadCovered } = useShell();

  return useCallback(
    (messageId: string, approvalId?: string) => {
      if (isThreadCovered) closeAll();
      void jumpTo({ messageId, bubbleKey: "", approvalId });
    },
    [closeAll, isThreadCovered, jumpTo],
  );
}
