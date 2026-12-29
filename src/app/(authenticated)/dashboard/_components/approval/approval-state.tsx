import { Check, CircleAlert, Minus } from "lucide-react";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import type { StateText } from "./describe-state";

const ICONS = { done: Check, stopped: Minus, problem: CircleAlert } as const;

export function ApprovalStateLine({ kind, text, time }: StateText) {
  const Icon = kind === "working" ? Spinner : ICONS[kind];

  return (
    <p
      className={cn(
        "mt-0.5 flex items-start gap-1.5",
        kind === "problem"
          ? "text-destructive text-row"
          : "text-muted-foreground text-detail",
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      {/* What went wrong can be selected, also where the whole card is a button */}
      <span
        className={cn(
          "min-w-0 break-words",
          kind === "problem" && "relative z-10",
        )}
      >
        {text}
        {time && (
          <>
            , <span className="whitespace-nowrap">{time}</span>
          </>
        )}
      </span>
    </p>
  );
}
