"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { trpc } from "~/clients/trpc";

/** Requests are decided on Info or in the conversation, so this only leads there. */
export function WaitingLink() {
  const { data } = trpc.assistant.listApprovals.useQuery();
  const count = data?.length ?? 0;
  if (count === 0) return null;

  return (
    <Link
      href="/dashboard/info"
      className="bg-muted hover:bg-accent active:bg-accent rounded-panel focus-visible:ring-ring text-row flex min-h-13 items-center justify-between gap-3 px-4 font-medium transition-colors outline-none focus-visible:ring-2"
    >
      {count === 1
        ? "1 request is waiting for you"
        : `${count} requests are waiting for you`}
      <ChevronRight aria-hidden className="text-muted-foreground size-4" />
    </Link>
  );
}
