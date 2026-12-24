"use client";

import { NotifyPrompt } from "../../notifications/notify-prompt";
import { HoldHint } from "../actions/hold-hint";
import { useConversation } from "../store/use-conversation";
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
