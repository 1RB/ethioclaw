"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import type { OutgoingMessage } from "./conversation/contract";
import { usePendingPromptStore } from "./pending-prompt-store";

/** Sends a message from another screen and shows the conversation. */
export function useAskAssistant(): (message: OutgoingMessage) => void {
  const router = useRouter();
  const addPrompt = usePendingPromptStore((s) => s.add);

  return useCallback(
    ({ text, action }: OutgoingMessage) => {
      addPrompt({
        prompt: text,
        suggestionId: action?.type === "suggestion" ? action.id : undefined,
      });
      router.push("/dashboard/chat");
    },
    [router, addPrompt],
  );
}
