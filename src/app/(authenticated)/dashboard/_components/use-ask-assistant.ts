"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { usePendingPromptStore } from "./pending-prompt-store";

/** Opens chat and sends the prompt there. */
export function useAskAssistant() {
  const router = useRouter();
  const setPrompt = usePendingPromptStore((s) => s.setPrompt);

  return useCallback(
    (prompt: string) => {
      setPrompt(prompt);
      router.push("/dashboard/chat");
    },
    [router, setPrompt],
  );
}
