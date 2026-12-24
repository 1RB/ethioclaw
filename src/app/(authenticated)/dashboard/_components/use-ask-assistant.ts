"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { usePendingPromptStore } from "./pending-prompt-store";

/** Opens chat and sends the prompt there, once chat is free. */
export function useAskAssistant() {
  const router = useRouter();
  const addPrompt = usePendingPromptStore((s) => s.add);

  return useCallback(
    (prompt: string, suggestionId?: string) => {
      addPrompt({ prompt, suggestionId });
      router.push("/dashboard/chat");
    },
    [router, addPrompt],
  );
}
