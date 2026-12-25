"use client";

import { useOpenGlide } from "~/app/(authenticated)/dashboard/_components/conversation/use-open-glide";
import { WorkingStatus } from "~/components/core/working-status";

interface SampleWorkingProps {
  label: string | null;
}

/** As in the app: three dots, and what is being done. */
export function SampleWorking({ label }: SampleWorkingProps) {
  const bubbleRef = useOpenGlide<HTMLDivElement>(label ?? "");

  return (
    <>
      <WorkingStatus label={label ?? "Working"} />
      <div
        ref={bubbleRef}
        aria-hidden
        className="bg-bubble-them text-bubble-them-muted rounded-bubble animate-bubble-in flex min-h-10 w-fit max-w-full items-center gap-2.5 overflow-hidden px-3.5 py-[9px]"
      >
        <span className="flex h-5 shrink-0 items-center gap-1">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="animate-dot size-[7px] rounded-full bg-current"
              style={{ animationDelay: `${dot * 160}ms` }}
            />
          ))}
        </span>
        {label && (
          <span className="text-row min-w-0 truncate transition-opacity duration-150 starting:opacity-0">
            {label}
          </span>
        )}
      </div>
    </>
  );
}
