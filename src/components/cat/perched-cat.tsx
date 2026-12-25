"use client";

import { useRef, useState } from "react";
import { cn } from "~/lib/utils";
import { CatBody } from "./cat-body";
import { CatPaw } from "./cat-paw";
import { POSES } from "./cat-pose";
import { BODY_HEIGHT, CAT_HEIGHT, catPx } from "./cat-size";
import type { CatState } from "./cat-state";
import { useCat } from "./use-cat";

interface PerchedCatProps {
  sentence: string;
  state: CatState;
  hasEntrance: boolean;
  onGone: () => void;
  className?: string;
}

/** The drawing on the card, for as long as there is something to see. */
export function PerchedCat({
  sentence,
  state,
  hasEntrance,
  onGone,
  className,
}: PerchedCatProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sentenceRef = useRef<HTMLParagraphElement>(null);
  // Only the first drawing is React's, so a render can't undo a movement
  const [pose] = useState(POSES[state]);
  useCat(
    { rootRef, bodyRef, sentenceRef, windowRef },
    { state, sentence, hasEntrance, hasBlink: true, onGone },
  );

  return (
    <div
      ref={rootRef}
      data-perch
      className={cn(
        "text-cat pointer-events-none relative z-10",
        // A pixel over the card's border, so that it sits on it
        state !== "gone" && "-mb-px",
        className,
      )}
      style={{ height: state === "gone" ? 0 : catPx(CAT_HEIGHT) }}
    >
      <div
        aria-hidden
        className="absolute bottom-0 left-3 forced-color-adjust-none"
        style={{ height: catPx(BODY_HEIGHT) }}
      >
        <CatPaw pose={pose} />
      </div>
      <div
        ref={windowRef}
        className="absolute right-[calc(-1*var(--reach,0px))] bottom-0 left-0 overflow-hidden"
        style={{ height: catPx(CAT_HEIGHT) }}
      >
        <CatBody
          ref={bodyRef}
          sentenceRef={sentenceRef}
          sentence={sentence}
          pose={pose}
          className="absolute bottom-0 left-3 max-w-[calc(100%-0.75rem-28*var(--cat-px)-var(--reach,0px))]"
        />
      </div>
    </div>
  );
}
