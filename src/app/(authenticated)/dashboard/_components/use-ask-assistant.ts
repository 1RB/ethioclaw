"use client";

import { useCallback } from "react";
import type { OutgoingMessage } from "./conversation/contract";
import { useConversationActions } from "./conversation/store/use-conversation-actions";
import { useShell } from "./shell/shell-context";
import { useLimitNotice } from "./use-limit-notice";

/**
 * Sends a message from another screen and shows the conversation. False if the
 * day's limit is reached, so whatever asked has to stay as it is.
 */
export function useAskAssistant(): (message: OutgoingMessage) => boolean {
  const { send } = useConversationActions();
  const { closeAll, isThreadCovered } = useShell();
  const isClosed = useLimitNotice();

  return useCallback(
    (message: OutgoingMessage) => {
      if (isClosed()) return false;
      send(message);
      if (isThreadCovered) closeAll();
      return true;
    },
    [closeAll, isClosed, send, isThreadCovered],
  );
}
