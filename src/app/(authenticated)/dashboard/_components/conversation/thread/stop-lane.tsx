"use client";

import { useLayoutEffect, useRef } from "react";
import { useConversation } from "../store/use-conversation";
import { StopButton } from "./stop-button";
import { useIsWriting } from "./use-is-writing";

/**
 * Stop follows along a long reply, but never over the messages before it. It
 * stands outside of the rows, so it keeps still while they glide.
 */
export function StopLane() {
  const run = useConversation((state) => state.run);
  const isWriting = useIsWriting();
  const laneRef = useRef<HTMLDivElement>(null);

  // How far down the reply starts only changes when it comes and goes.
  const replyId = run?.replyId;
  useLayoutEffect(() => {
    const lane = laneRef.current;
    const content = lane?.offsetParent;
    if (!lane || !content) return;
    const row = replyId
      ? content.querySelector<HTMLElement>(
          `[data-row="${CSS.escape(replyId)}"]`,
        )
      : null;
    const rows = row?.offsetParent;
    lane.style.top =
      row && rows instanceof HTMLElement
        ? `${rows.offsetTop + row.offsetTop}px`
        : "auto";
  }, [replyId, isWriting]);

  if (!run) return null;
  return (
    <div
      ref={laneRef}
      className="bottom-composer pointer-events-none absolute right-1.5 mb-2.5 flex min-h-11 items-end md:right-2.5"
    >
      <div className="bottom-composer-gap pointer-events-auto sticky">
        <StopButton />
      </div>
    </div>
  );
}
