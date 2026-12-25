import { CircleAlert } from "lucide-react";
import { DrawnMark } from "~/components/core/drawn-mark";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import type { StateText } from "./describe-state";

const MARKS = { done: "tick", stopped: "dash" } as const;

interface ApprovalStateLineProps extends StateText {
  /** In the moment it was decided, its mark is drawn. */
  draws?: boolean;
}

export function ApprovalStateLine({
  kind,
  text,
  draws,
}: ApprovalStateLineProps) {
  const Icon = kind === "working" ? Spinner : CircleAlert;

  return (
    <p
      className={cn(
        "text-row mt-2 flex items-start gap-2",
        kind === "problem" ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {kind === "done" || kind === "stopped" ? (
        <DrawnMark mark={MARKS[kind]} draws={draws} className="mt-0.5" />
      ) : (
        <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      )}
      <span className="min-w-0 break-words">{text}</span>
    </p>
  );
}
