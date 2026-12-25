"use client";

import { useStore } from "zustand";
import { NotifyPrompt } from "../../notifications/notify-prompt";
import { HoldHint } from "../actions/hold-hint";
import { getIsWaiting } from "../store/get-is-waiting";
import { useConversation } from "../store/use-conversation";
import { workSignals } from "../store/work-signals";
import { getNextStep } from "./get-next-step";
import { NextSteps } from "./next-steps";
import { useIsWriting } from "./use-is-writing";
import { WorkingBubble } from "./working-bubble";

/** What stands after the last message: the work under way, or ways to go on. */
export function ThreadFooter() {
  const run = useConversation((state) => state.run);
  const hasPending = useConversation(({ pending }) => pending.length > 0);
  const isWriting = useIsWriting();
  const nextStep = useConversation(getNextStep);
  // Before its first word, there is no reply to say it at
  const isStopping = useConversation(
    ({ stopping, messages }) =>
      stopping !== null && !messages.some(({ id }) => id === stopping.replyId),
  );
  const isWaiting = useConversation(getIsWaiting);
  const isGoingOn = useStore(workSignals, (state) => state.isGoingOn);

  // The place of the dots, from the start. So a message sent or a
  // request approved moves the thread once.
  if (!run && (isStopping || isWaiting || isGoingOn)) {
    return (
      <div className="flex h-13 items-center px-1 pt-3">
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
        <div className="pt-3">
          <WorkingBubble run={run} />
        </div>
      )}
      {!run && hasPending && (
        <div className="pt-1.5">
          <NotifyPrompt reason="approval" />
        </div>
      )}
      {nextStep ? (
        <NextSteps step={nextStep} />
      ) : (
        !run && !hasPending && <HoldHint />
      )}
    </>
  );
}
