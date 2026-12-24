"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import type { OutgoingMessage } from "./conversation/contract";
import { useConversationActions } from "./conversation/store/use-conversation-actions";
import { THREAD_PATH } from "./shell/screens";
import { useShell } from "./shell/shell-context";

/** Sends a message from another screen and shows the conversation. */
export function useAskAssistant(): (message: OutgoingMessage) => void {
  const router = useRouter();
  const { send } = useConversationActions();
  const { isThreadCovered } = useShell();

  return useCallback(
    (message: OutgoingMessage) => {
      send(message);
      if (isThreadCovered) router.push(THREAD_PATH);
    },
    [router, send, isThreadCovered],
  );
}
