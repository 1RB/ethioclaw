import { Check, CircleAlert, Minus } from "lucide-react";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import type { StateText } from "./describe-state";

const ICONS = { done: Check, stopped: Minus, problem: CircleAlert } as const;

export function ApprovalStateLine({ kind, text }: StateText) {
  const Icon = kind === "working" ? Spinner : ICONS[kind];

  return (
    <p
      className={cn(
        "text-row mt-2 flex items-start gap-2",
        kind === "problem" ? "text-destructive" : "text-muted-foreground",
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0 break-words">{text}</span>
    </p>
  );
}
