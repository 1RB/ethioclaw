"use client";

import { useEffect } from "react";
import { leaveAccountPanel } from "~/components/account/account-panel-store";
import { showActionToast } from "~/components/core/toast-notifications";
import {
  clearFirstMessage,
  confirmFirstMessageFromAddress,
  resolveFirstMessage,
} from "~/lib/first-message";
import { takeJoined } from "~/lib/joined-cookie";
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
    const joined = takeJoined();
    if (!joined) return;
    showActionToast({
      message:
        joined === "done"
          ? "Sign in with hello from now on. To keep others out, your password ended, apps and Telegram were disconnected, and scheduled tasks were paused."
          : "Sign in with hello from now on. To keep others out, your password ended, Telegram was disconnected, and scheduled tasks were paused. Some apps may still be connected, so check them.",
      action: "Got it",
      onAction: () => undefined,
    });
  }, []);

  useEffect(() => {
    if (isLoading) return;
    // The thread says so and can try again. The message waits for that.
    if (hasFailed) {
      void leaveAccountPanel();
      return;
    }
    confirmFirstMessageFromAddress(userId);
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
