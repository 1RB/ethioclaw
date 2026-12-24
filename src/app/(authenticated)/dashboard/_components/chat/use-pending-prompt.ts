"use client";

import { useEffect } from "react";
import { usePendingPromptStore } from "../pending-prompt-store";

/** Sends a prompt handed over by another screen, once, as soon as chat is free. */
export function usePendingPrompt(
  canSend: boolean,
  onSend: (prompt: string) => void,
) {
  const hasPrompt = usePendingPromptStore((s) => s.prompt !== null);

  useEffect(() => {
    if (!hasPrompt || !canSend) return;
    // Taking it empties the store, so a repeated effect finds nothing to send.
    const prompt = usePendingPromptStore.getState().takePrompt();
    if (prompt) onSend(prompt);
  }, [hasPrompt, canSend, onSend]);
}
