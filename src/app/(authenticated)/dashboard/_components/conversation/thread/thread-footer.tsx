"use client";

import { useStore } from "zustand";
import { cn } from "~/lib/utils";
import { NotifyPrompt } from "../../notifications/notify-prompt";
import { HoldHint } from "../actions/hold-hint";
import type { ConversationState } from "../contract";
import { getReplyBlocks } from "../message/get-reply-blocks";
import { getHasPending } from "../store/get-has-pending";
import { getIsWaiting } from "../store/get-is-waiting";
import { useConversation } from "../store/use-conversation";
import { workSignals } from "../store/work-signals";
import { getNextStep } from "./get-next-step";
import { NextSteps } from "./next-steps";
import { useIsWriting } from "./use-is-writing";
import { WorkingBubble } from "./working-bubble";

const DOTS_GAP = { message: "pt-3", block: "pt-2", bubble: "pt-0.5" } as const;

/** What the dots come after: another message, or a part of their own reply. */
function getAbove({ messages, run }: ConversationState): keyof typeof DOTS_GAP {
  const last = messages[messages.length - 1];
  if (!last || last.id !== run?.replyId) return "message";
  const block = getReplyBlocks(last).at(-1);
  if (!block) return "message";
  return block.type === "bubble" ? "bubble" : "block";
}

/** Whether a request has no words of the assistant below it. */
function getEndsWithCard({ messages }: ConversationState): boolean {
  const last = messages[messages.length - 1];
  return (
    last?.role === "assistant" && getReplyBlocks(last).at(-1)?.type === "card"
  );
}

interface ThreadFooterProps {
  /** Below the messages there is a line for a hint. */
  hasFreeLine: boolean;
}

/** What stands after the last message: the work under way, or ways to go on. */
export function ThreadFooter({ hasFreeLine }: ThreadFooterProps) {
  const run = useConversation((state) => state.run);
  const hasPending = useConversation(getHasPending);
  const endsWithCard = useConversation(getEndsWithCard);
  const isWriting = useIsWriting();
  const above = useConversation(getAbove);
  const nextStep = useConversation(getNextStep);
  // Before its first word, there is no reply to say it at
  const isStopping = useConversation(
    ({ stopping, messages }) =>
      stopping !== null && !messages.some(({ id }) => id === stopping.replyId),
  );
  const isWaiting = useConversation(getIsWaiting);
  const isGoingOn = useStore(workSignals, (state) => state.isGoingOn);

  // Each has a key, or one would slide to the place of another as an answered
  // card closes.
  // The place of the dots, from the start. So a message sent or a
  // request approved moves the thread once.
  if (!run && (isStopping || isWaiting || isGoingOn)) {
    return (
      <div key="place" className="flex h-13 items-center px-1 pt-3">
        {isStopping && (
          <p
            role="status"
            className="text-muted-foreground text-detail transition-opacity duration-120 starting:opacity-0"
          >
            Stopping…
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      {run && !isWriting && (
        // Where the next words of the reply will stand
        <div key="dots" className={DOTS_GAP[above]}>
          <WorkingBubble run={run} />
        </div>
      )}
      {!run && hasPending && (
        // As high as the dots, which take its place once it was answered. Then
        // the card doesn't move from under the finger
        <div
          key="offer"
          className={cn("not-empty:pt-2", endsWithCard && "min-h-9")}
        >
          <NotifyPrompt reason="approval" />
        </div>
      )}
      {nextStep ? (
        <NextSteps step={nextStep} />
      ) : (
        hasFreeLine && !run && !hasPending && <HoldHint />
      )}
    </>
  );
}
