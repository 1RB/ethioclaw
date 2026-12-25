"use client";

import { useEffect } from "react";
import { leaveAccountPanel } from "~/components/account/account-panel-store";
import { clearFirstMessage, resolveFirstMessage } from "~/lib/first-message";
import { focusComposer } from "../composer/composer-focus";
import { conversationStore } from "../store/conversation-store";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";

function focusMessages(): void {
  document
    .querySelector<HTMLElement>('[role="log"]')
    ?.focus({ preventScroll: true });
}

/**
 * Sends what they wrote before they had an account, or puts it in the field with
 * `fill`. Then the account panel leaves. It waits for the history, since only
 * that tells whether they wrote here before.
 */
export function useFirstMessage(
  userId: string,
  fill: (text: string) => void,
): void {
  const { send } = useConversationActions();
  const isLoading = useConversation(
    (state) => state.instanceId === "" || state.isLoading,
  );
  const hasFailed = useConversation((state) => state.error !== null);

  useEffect(() => {
    if (isLoading) return;
    // The thread says so and can try again. The message waits for that.
    if (hasFailed) {
      void leaveAccountPanel();
      return;
    }
    const { messages, hasOlder } = conversationStore.getState();
    const step = resolveFirstMessage({
      userId,
      hasOlder,
      ownMessageIds: messages
        .filter(({ role }) => role === "user")
        .map(({ id }) => id),
    });
    if (step.type === "send") {
      const { id, text, draft, action } = step;
      send({ id, text, action });
      if (draft) fill(draft);
    } else if (step.type === "fill") {
      fill(step.text);
    }
    clearFirstMessage();
    void leaveAccountPanel().then((wasOpen) => {
      const hasMouse = window.matchMedia("(pointer: fine)").matches;
      if (step.type === "fill" || (wasOpen && hasMouse)) focusComposer();
      else if (wasOpen) focusMessages();
    });
  }, [isLoading, hasFailed, userId, send, fill]);
}
