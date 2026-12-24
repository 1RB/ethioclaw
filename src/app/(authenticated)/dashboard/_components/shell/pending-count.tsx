"use client";

import { trpc } from "~/clients/trpc";
import { useHydrated } from "~/components/core/use-hydrated";
import { cn } from "~/lib/utils";

export function PendingCount({ className }: { className?: string }) {
  const { data } = trpc.assistant.listApprovals.useQuery(undefined, {
    refetchInterval: 30_000,
  });
  // Home prefetches this query, so it can already be filled during hydration.
  const hydrated = useHydrated();
  const count = hydrated ? (data?.length ?? 0) : 0;
  if (count === 0) return null;

  return (
    <span
      className={cn(
        "bg-signal text-signal-foreground flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium tabular-nums",
        className,
      )}
    >
      {count}
      <span className="sr-only"> waiting for your OK</span>
    </span>
  );
}
