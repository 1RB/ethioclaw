"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useCanBeNotified } from "../../notifications/use-can-be-notified";
import { NotifyPrompt } from "../../notifications/notify-prompt";
import type { LiveRun } from "../contract";
import { SwapText } from "~/components/core/swap-text";
import { WorkingStatus } from "~/components/core/working-status";
import { noteDots } from "../message/dots-size";
import { workSignals } from "../store/work-signals";
import { useOpenGlide } from "../use-open-glide";

const LONG_MS = 20_000;
const DOT_CYCLE_MS = 1_500;

/** Three dots, and what is being done. It turns into the first bubble of the reply. */
export function WorkingBubble({ run }: { run: LiveRun }) {
  const canBeNotified = useCanBeNotified();
  const [isLong, setIsLong] = useState(false);

  useEffect(() => {
    setIsLong(false);
    const left = run.startedAt + LONG_MS - Date.now();
    const timer = setTimeout(() => setIsLong(true), Math.max(0, left));
    return () => clearTimeout(timer);
  }, [run.startedAt]);

  const bubbleRef = useOpenGlide<HTMLDivElement>(run.label ?? "");
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    return () => {
      // It is still on the page here
      if (bubble) noteDots(bubble);
    };
  }, [bubbleRef]);

  const hasLabel = Boolean(run.label);
  // While it can be seen, the header doesn't say the same
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    if (!hasLabel || !bubble) return;
    const setSeen = (isLabelInSight: boolean) =>
      workSignals.setState({ isLabelInSight });
    setSeen(true);
    const observer = new IntersectionObserver(([entry]) =>
      setSeen(entry?.isIntersecting ?? false),
    );
    observer.observe(bubble);
    return () => {
      observer.disconnect();
      setSeen(false);
    };
  }, [bubbleRef, hasLabel]);

  // Going away and coming back doesn't start the dots over.
  const [phase] = useState(() => Date.now() % DOT_CYCLE_MS);

  return (
    <div>
      <WorkingStatus label={run.label ?? "Working"} />
      <div
        ref={bubbleRef}
        aria-hidden
        className="bg-bubble-them text-bubble-them-muted rounded-bubble flex min-h-10 w-fit max-w-[min(100%-2.75rem,40rem)] items-center gap-2.5 overflow-hidden px-3.5 py-[9px]"
      >
        <span className="flex h-5 shrink-0 items-center gap-1">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="animate-dot size-[7px] rounded-full bg-current"
              style={{ animationDelay: `${dot * 160 - phase}ms` }}
            />
          ))}
        </span>
        {run.label && (
          <SwapText
            text={run.label}
            className="text-row transition-opacity duration-150 starting:opacity-0"
          />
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
