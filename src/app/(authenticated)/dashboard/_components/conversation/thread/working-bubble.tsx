"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCanBeNotified } from "../../notifications/use-can-be-notified";
import { NotifyPrompt } from "../../notifications/notify-prompt";
import type { LiveRun } from "../contract";
import { noteDots, noteDotsGone } from "../message/dots-size";
import { useConversation } from "../store/use-conversation";
import { isUsingBrowser } from "./is-using-browser";

const LONG_MS = 20_000;
const DOT_CYCLE_MS = 1_500;

/** Three dots, and what is being done. It turns into the first bubble of the reply. */
export function WorkingBubble({ run }: { run: LiveRun }) {
  const canBeNotified = useCanBeNotified();
  // The card of the browser says it, and shows it
  const isOnCard = useConversation(isUsingBrowser);
  const label = isOnCard ? null : run.label;
  const [isLong, setIsLong] = useState(false);

  useEffect(() => {
    setIsLong(false);
    const left = run.startedAt + LONG_MS - Date.now();
    const timer = setTimeout(() => setIsLong(true), Math.max(0, left));
    return () => clearTimeout(timer);
  }, [run.startedAt]);

  const bubbleRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (bubbleRef.current) noteDots(bubbleRef.current);
    return noteDotsGone;
  });

  // Going away and coming back doesn't start the dots over.
  const [phase] = useState(() => Date.now() % DOT_CYCLE_MS);

  return (
    <div>
      <div
        ref={bubbleRef}
        role="status"
        className="bg-bubble-them text-bubble-them-muted rounded-bubble flex min-h-10 w-fit max-w-[min(100%-2.75rem,40rem)] items-center gap-2.5 px-3.5 py-[9px]"
      >
        <span className="sr-only">{run.label ?? "Working"}</span>
        <span aria-hidden className="flex h-5 items-center gap-1">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="animate-dot size-[7px] rounded-full bg-current"
              style={{ animationDelay: `${dot * 160 - phase}ms` }}
            />
          ))}
        </span>
        {label && (
          <span
            aria-hidden
            key={label}
            className="text-row min-w-0 truncate transition-opacity duration-150 starting:opacity-0"
          >
            {label}
          </span>
        )}
      </div>
      {isLong && (
        <div className="space-y-1 px-1 pt-1.5">
          <p className="text-muted-foreground text-detail pr-11">
            {canBeNotified === false
              ? "You can close this. The answer will be here when you're back."
              : "You can close this. I'll carry on."}
          </p>
          <NotifyPrompt reason="long_work" />
        </div>
      )}
    </div>
  );
}
