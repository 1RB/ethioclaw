"use client";

import { useState } from "react";
import { cn } from "~/lib/utils";
import type { CardField } from "./get-card-calls";

const LONG_CHARS = 420;
const LONG_LINES = 9;

/** Every value word for word. A label that says nothing more is only read out. */
export function ApprovalField({ label, value, isCode, look }: CardField) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isLong =
    value.length > LONG_CHARS || value.split("\n").length > LONG_LINES;

  return (
    <div
      className={cn(
        "grid gap-x-4",
        look === "line"
          ? "grid-cols-[3.75rem_1fr]"
          : look !== "text" && "@md:grid-cols-[5.5rem_1fr]",
        look === "text" && "pt-2.5 first:pt-0",
      )}
    >
      <dt
        className={cn(
          "text-muted-foreground text-detail break-words",
          look === "text"
            ? "sr-only"
            : look === "line"
              ? "pt-0.5"
              : "@md:pt-0.5",
        )}
      >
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
            className="text-signal focus-visible:ring-ring text-detail rounded-control -mx-1 inline-flex min-h-11 items-center px-1 font-medium outline-none focus-visible:ring-2 pointer-fine:min-h-8"
          >
            {isExpanded ? "Show less" : "Show all"}
          </button>
        )}
      </dd>
    </div>
  );
}
