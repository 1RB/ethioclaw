"use client";

import { trpc, type RouterOutputs } from "~/clients/trpc";
import { AlertDialog } from "~/components/core/confirm-dialog";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import { useKeyChanged } from "./use-key-changed";

type OwnKey = NonNullable<RouterOutputs["ownKey"]["get"]>;

const PROBLEMS: Record<Exclude<OwnKey["state"], "works">, string> = {
  refused: "Claude doesn't accept this key anymore, so it isn't used.",
  no_credit:
    "Its account has no credit left or reached its spending limit, so it isn't used.",
};

const CENT = 0.01;

function describeSpending(dollars: number): string {
  if (dollars === 0) return "Not used today";
  return dollars < CENT
    ? "Less than $0.01 used today"
    : `About $${dollars.toFixed(2)} used today`;
}

interface ApiKeyStatusProps {
  ownKey: OwnKey;
  onReplace: () => void;
}

/** The key that is stored, which can only be told by its last characters. */
export function ApiKeyStatus({
  ownKey: { ending, state, spentToday },
  onReplace,
}: ApiKeyStatusProps) {
  const refresh = useKeyChanged();
  const check = trpc.ownKey.check.useMutation({
    onError: trpcToastOnError,
    onSettled: refresh,
  });
  const remove = trpc.ownKey.remove.useMutation({
    onError: trpcToastOnError,
    onSuccess: refresh,
  });
  const { data: usage } = trpc.trustclaw.getTodayUsage.useQuery();
  const isWorking = state === "works";

  const handleCheck = async () => {
    try {
      await check.mutateAsync();
      showSuccessToast("Your key works again");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  const handleRemove = async () => {
    try {
      await remove.mutateAsync();
      showSuccessToast("API key removed");
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <div>
      <p className="text-row font-medium">Key ending in {ending}</p>
      <p
        role="status"
        className={cn(
          "text-detail mt-0.5 max-w-prose",
          isWorking ? "text-muted-foreground" : "text-destructive",
        )}
      >
        {!isWorking
          ? PROBLEMS[state]
          : usage?.ownKeyReason === "paused"
            ? "In use, because our own access to Claude doesn't work right now."
            : usage?.ownKeyReason
              ? `In use until the free use starts again ${usage.startsAgain}.`
              : "Ready for when the free use runs out."}
      </p>
      <p className="text-muted-foreground text-detail tabular-nums">
        {describeSpending(spentToday)}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {!isWorking && (
          <Button
            variant="outline"
            size="fit"
            disabled={check.isPending}
            onClick={() => void handleCheck()}
          >
            {check.isPending && <Spinner />}
            Check again
          </Button>
        )}
        <Button variant="outline" size="fit" onClick={onReplace}>
          Replace
        </Button>
        <AlertDialog
          trigger={
            <Button
              variant="ghost"
              size="fit"
              className="text-destructive hover:text-destructive"
              disabled={remove.isPending}
            >
              Remove
            </Button>
          }
          title="Remove your API key?"
          description="Your assistant then stops at the daily limit again. The key itself stays valid until you delete it in the Claude Console."
          confirmLabel="Remove"
          onConfirm={handleRemove}
          isPending={remove.isPending}
        />
      </div>
    </div>
  );
}
