"use client";

import { ChevronRight } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { AppIcon } from "../approval/app-icon";

interface WaitingRowProps {
  approval: RouterOutputs["assistant"]["listApprovals"][number];
  onReview: () => void;
}

export function WaitingRow({ approval, onReview }: WaitingRowProps) {
  const { title, app } = approval;

  return (
    <button
      type="button"
      onClick={onReview}
      className="hover:bg-accent active:bg-accent focus-visible:ring-ring flex min-h-15 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
    >
      <AppIcon app={app} size={22} />
      <span className="min-w-0 flex-1">
        <span className="text-row line-clamp-2 font-medium break-words">
          {title}
        </span>
        <span className="text-muted-foreground text-detail block truncate">
          {app.name}
        </span>
      </span>
      <span className="text-signal text-detail shrink-0 font-medium">
        Review
      </span>
      <ChevronRight aria-hidden className="text-signal -ml-2 size-4 shrink-0" />
    </button>
  );
}
