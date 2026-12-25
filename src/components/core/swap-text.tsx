"use client";

import { useState } from "react";
import { cn } from "~/lib/utils";

interface SwapTextProps {
  text: string;
  /** Where the words stand in their place. */
  align?: "start" | "center" | "end";
  /** Something else stands in its place. Words that change meanwhile are simply new. */
  isHidden?: boolean;
  className?: string;
}

interface Shown {
  text: string;
  old: string | null;
  isHidden: boolean;
}

const PLACE = {
  start: "left-0",
  center: "left-1/2 -translate-x-1/2",
  end: "right-0",
};

/** Words that change in place. The old ones fade out while the new ones come in. */
export function SwapText({
  text,
  align = "start",
  isHidden = false,
  className,
}: SwapTextProps) {
  const [shown, setShown] = useState<Shown>({ text, old: null, isHidden });
  if (text !== shown.text || isHidden !== shown.isHidden) {
    const isNew = text !== shown.text;
    const old = isNew && !shown.isHidden ? shown.text : null;
    setShown({ text, old, isHidden });
  }
  const { old } = shown;

  return (
    <span
      className={cn(
        "relative inline-grid min-w-0 grid-cols-1 transition-opacity duration-120 ease-out",
        isHidden && "opacity-0",
        className,
      )}
    >
      {old !== null && (
        <span
          key={`old ${old}`}
          aria-hidden
          onAnimationEnd={() => setShown({ text, old: null, isHidden })}
          className={cn(
            "animate-words-out pointer-events-none absolute top-0 w-max max-w-full truncate",
            PLACE[align],
          )}
        >
          {old}
        </span>
      )}
      <span
        key={text}
        className={cn(
          "min-w-0 truncate",
          align === "center" && "text-center",
          align === "end" && "text-right",
          old !== null && "animate-words-in",
        )}
      >
        {text}
      </span>
    </span>
  );
}
