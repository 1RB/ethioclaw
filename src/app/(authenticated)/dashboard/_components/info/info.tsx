"use client";

import { useHydrated } from "~/components/core/use-hydrated";
import { InfoContent } from "./info-content";
import { InfoSkeleton } from "./info.skeleton";

interface InfoProps {
  /** False until it is first opened. Until then only its outline is there. */
  isLoaded: boolean;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
}

/** What a contact card is to a chat: who this is, what it holds and its settings. */
export function Info({ isLoaded, dailyCheck }: InfoProps) {
  const isHydrated = useHydrated();
  return isLoaded && isHydrated ? (
    <InfoContent dailyCheck={dailyCheck} />
  ) : (
    <InfoSkeleton />
  );
}
