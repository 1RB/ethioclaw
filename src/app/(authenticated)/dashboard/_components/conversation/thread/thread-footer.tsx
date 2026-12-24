"use client";

import { NotifyPrompt } from "../../notifications/notify-prompt";
import { HoldHint } from "../actions/hold-hint";
import { useConversation } from "../store/use-conversation";
import { useIsWriting } from "./use-is-writing";
import { WorkingBubble } from "./working-bubble";

/** What stands after the last message while something runs. */
export function ThreadFooter() {
  const run = useConversation((state) => state.run);
  const hasPending = useConversation(({ pending }) => pending.length > 0);
  const isWriting = useIsWriting();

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
      {!run && !hasPending && <HoldHint />}
    </>
  );
}
