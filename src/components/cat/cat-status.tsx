"use client";

import { useRef, type Ref } from "react";
import { cn } from "~/lib/utils";
import { CatBody } from "./cat-body";
import { RESTING } from "./cat-pose";
import { catPx } from "./cat-size";
import { useCat } from "./use-cat";

interface CatStatusProps {
  /** What is being done, like "Checking your Friday". */
  label: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The cat instead of typing dots. It keeps still and only grows or draws in with
 * its text. The tip of its tail says that the work goes on. 40 px high, like a
 * bubble with one line. A screen reader hears it from `WorkingStatus`.
 */
export function CatStatus({ label, className, ref }: CatStatusProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sentenceRef = useRef<HTMLParagraphElement>(null);
  useCat({ rootRef, bodyRef, sentenceRef }, { sentence: label });

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("w-fit max-w-full", className)}
      // Above, room for the ears. On the right, for the tail
      style={{ paddingTop: catPx(12), paddingRight: catPx(24) }}
    >
      <div ref={rootRef}>
        <CatBody
          ref={bodyRef}
          sentenceRef={sentenceRef}
          sentence={label}
          pose={RESTING}
          isWorking
          className="max-w-full"
        />
      </div>
    </div>
  );
}
