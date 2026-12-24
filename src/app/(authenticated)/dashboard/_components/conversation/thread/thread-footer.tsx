"use client";

import { useLayoutEffect, useRef } from "react";
import { NotifyPrompt } from "../../notifications/notify-prompt";
import { HoldHint } from "../actions/hold-hint";
import { useConversation } from "../store/use-conversation";
import { StopButton } from "./stop-button";
import { useIsWriting } from "./use-is-writing";
import { WorkingBubble } from "./working-bubble";

/** What stands after the last message while something runs. */
export function ThreadFooter() {
  const run = useConversation((state) => state.run);
  const hasPending = useConversation(({ pending }) => pending.length > 0);
  const isWriting = useIsWriting();
  const laneRef = useRef<HTMLDivElement>(null);

  // Stop follows along a long reply, but never over the messages before it. How
  // far down the reply starts only changes when it comes and goes.
  const replyId = run?.replyId;
  useLayoutEffect(() => {
    const lane = laneRef.current;
    const content = lane?.offsetParent;
    if (!lane || !(content instanceof HTMLElement)) return;
    const row =
      replyId &&
      content.querySelector<HTMLElement>(`[data-row="${CSS.escape(replyId)}"]`);
    lane.style.top = row ? `${row.offsetTop}px` : "auto";
  }, [replyId, isWriting]);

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
      {run && (
        <div
          ref={laneRef}
          className="pointer-events-none absolute right-1.5 bottom-2.5 flex min-h-11 items-end md:right-2.5"
        >
          <div className="pointer-events-auto sticky bottom-2.5">
            <StopButton />
          </div>
        </div>
      )}
    </>
  );
}
