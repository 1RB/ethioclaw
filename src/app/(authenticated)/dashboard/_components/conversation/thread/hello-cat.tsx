"use client";

import { useState } from "react";
import { CatMark } from "~/components/cat/cat-mark";
import { cn } from "~/lib/utils";

/**
 * The cat on the very first bubble, until the first message is sent. Put it into
 * a positioned box around the bubble: it takes no room, so nothing moves when it
 * goes.
 */
export function HelloCat({ isHere }: { isHere: boolean }) {
  // Someone who has written before never gets it
  const [isKnown, setIsKnown] = useState(isHere);
  if (isHere && !isKnown) setIsKnown(true);
  if (!isKnown) return null;

  return (
    <CatMark
      height={44}
      className={cn(
        // A pixel of the picture is below the feet
        "pointer-events-none absolute bottom-full left-3 -mb-px transition-opacity duration-120 starting:opacity-0",
        // Smaller where the time beside it is near
        "max-[374px]:h-[30px] max-[374px]:w-auto",
        !isHere && "opacity-0",
      )}
    />
  );
}
