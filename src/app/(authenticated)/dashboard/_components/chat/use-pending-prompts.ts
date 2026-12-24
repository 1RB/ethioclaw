"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useResolveSuggestion } from "../home/use-resolve-suggestion";
import {
  usePendingPromptStore,
  type PendingPrompt,
} from "../pending-prompt-store";
import type { useChatHook } from "../use-chat-hook";

/** Sends prompts handed over by other screens, one at a time as chat gets free. */
export function usePendingPrompts(
  canSend: boolean,
  sendMessage: ReturnType<typeof useChatHook>["sendMessage"],
) {
  const allPrompts = usePendingPromptStore((s) => s.prompts);
  const markSending = usePendingPromptStore((s) => s.markSending);
  const remove = usePendingPromptStore((s) => s.remove);
  const { mutateAsync: resolveSuggestion } = useResolveSuggestion();

  const send = useCallback(
    ({ id, prompt, suggestionId }: PendingPrompt) => {
      const wasSent = sendMessage(prompt, [], {
        onAccepted: () => {
          remove(id);
          if (suggestionId === undefined) return;
          resolveSuggestion({ id: suggestionId, status: "done" }).catch(() => {
            // The hook already restored the to-do and told the user
          });
        },
        onFailed: () => remove(id),
      });
      // Kept until confirmed so Home can't offer the same to-do again.
      if (wasSent) markSending(id);
    },
    [sendMessage, markSending, remove, resolveSuggestion],
  );

  const prompts = useMemo(
    () => allPrompts.filter((p) => !p.isSending),
    [allPrompts],
  );
  const next = prompts[0];
  useEffect(() => {
    if (canSend && next) send(next);
  }, [canSend, next, send]);

  return { prompts, send, remove };
}
