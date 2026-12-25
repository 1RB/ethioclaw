"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCanBeNotified } from "../../notifications/use-can-be-notified";
import { NotifyPrompt } from "../../notifications/notify-prompt";
import type { LiveRun } from "../contract";
import { CatStatus } from "~/components/cat/cat-status";
import { WorkingStatus } from "~/components/core/working-status";
import { noteDots, noteDotsGone } from "../message/dots-size";
import { workSignals } from "../store/work-signals";

const LONG_MS = 20_000;
const DOT_CYCLE_MS = 1_500;

/**
 * Three dots, like anyone who writes back. Once there is something to tell, the
 * cat says what is being done. It turns into the first bubble of the reply.
 */
export function WorkingBubble({ run }: { run: LiveRun }) {
  const canBeNotified = useCanBeNotified();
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

  // Between two steps the cat stays, rather than turning into dots and back
  const [hasCat, setHasCat] = useState(false);
  if (run.label && !hasCat) setHasCat(true);

  // While it can be seen, the header doesn't say the same
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    if (!hasCat || !bubble) return;
    const setSeen = (hasWorkingCat: boolean) =>
      workSignals.setState({ hasWorkingCat });
    setSeen(true);
    const observer = new IntersectionObserver(([entry]) =>
      setSeen(entry?.isIntersecting ?? false),
    );
    observer.observe(bubble);
    return () => {
      observer.disconnect();
      setSeen(false);
    };
  }, [hasCat]);

  // Going away and coming back doesn't start the dots over.
  const [phase] = useState(() => Date.now() % DOT_CYCLE_MS);

  return (
    <div>
      <WorkingStatus label={run.label ?? "Working"} />
      {hasCat ? (
        <CatStatus
          ref={bubbleRef}
          label={run.label ?? "Working"}
          className="max-w-[min(100%-2.75rem,40rem)] transition-opacity duration-120 starting:opacity-0"
        />
      ) : (
        <div
          ref={bubbleRef}
          aria-hidden
          className="bg-bubble-them text-bubble-them-muted rounded-bubble flex h-10 w-fit items-center gap-1 px-3.5"
        >
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="animate-dot size-[7px] rounded-full bg-current"
              style={{ animationDelay: `${dot * 160 - phase}ms` }}
            />
          ))}
        </div>
      )}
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
