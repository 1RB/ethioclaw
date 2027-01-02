"use client";

import { trpc } from "~/clients/trpc";

/** A key can open the chat again at the day's limit, or close it. */
export function useKeyChanged(): () => Promise<void> {
  const utils = trpc.useUtils();
  return async () => {
    await Promise.all([
      utils.ownKey.get.invalidate(),
      utils.trustclaw.getTodayUsage.invalidate(),
    ]);
  };
}
