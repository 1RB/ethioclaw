"use client";

import { useCallback } from "react";
import type { ReactionEmoji } from "~/server/api/routers/conversation/thread-message";
import type { BubbleTarget, ThreadItem } from "../contract";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversationActions } from "../store/use-conversation-actions";
import { getMyReaction } from "./get-my-reaction";
import { finishHoldHint } from "./use-hold-hint";

/** Picks an emoji. The one that is already there is taken back, or sent again if it failed. */
export function useReact() {
  const { react } = useConversationActions();

  return useCallback(
    (message: ThreadItem, target: BubbleTarget, picked: ReactionEmoji) => {
      const mine = getMyReaction(message, target.bubbleKey);
      const next =
        mine?.emoji === picked
          ? mine.retry
            ? mine.retry.emoji
            : null
          : picked;
      react(target, next);
      useComposerUi.setState({ feedbackFor: next === "👎" ? target : null });
      finishHoldHint();
    },
    [react],
  );
}
