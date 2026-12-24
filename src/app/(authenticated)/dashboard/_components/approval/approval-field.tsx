"use client";

import { useState } from "react";
import { cn } from "~/lib/utils";
import type { CardField } from "./get-card-calls";

const LONG_CHARS = 420;
const LONG_LINES = 9;

/** The label is above long texts and beside short ones, if there is room. */
export function ApprovalField({ label, value, isCode }: CardField) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isLong =
    value.length > LONG_CHARS || value.split("\n").length > LONG_LINES;

  return (
    <div className="grid gap-x-4 @md:grid-cols-[5.5rem_1fr]">
      <dt className="text-muted-foreground text-detail break-words @md:pt-0.5">
        {label}
      </dt>
      <dd className="text-row min-w-0">
        <div
          className={cn(
            "break-words whitespace-pre-wrap",
            isCode && "text-detail font-mono",
            isLong && !isExpanded && "line-clamp-8",
          )}
        >
          {value || <span className="text-muted-foreground">Empty</span>}
        </div>
        {isLong && (
          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-signal focus-visible:ring-ring text-detail -mx-1 inline-flex min-h-11 items-center rounded-md px-1 font-medium outline-none focus-visible:ring-2 pointer-fine:min-h-8"
          >
            {isExpanded ? "Show less" : "Show all"}
          </button>
        )}
      </dd>
    </div>
  );
}
