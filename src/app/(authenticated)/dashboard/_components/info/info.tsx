"use client";

import { useHydrated } from "~/components/core/use-hydrated";
import { InfoContent } from "./info-content";
import { InfoSkeleton } from "./info.skeleton";

/** What a contact card is to a chat: who this is, what it holds and its settings. */
export function Info({ dailyCheck }: { dailyCheck: string | null }) {
  const isHydrated = useHydrated();
  return isHydrated ? (
    <InfoContent dailyCheck={dailyCheck} />
  ) : (
    <InfoSkeleton />
  );
}
