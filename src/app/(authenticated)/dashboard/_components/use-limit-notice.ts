"use client";

import { useCallback } from "react";
import { showInfoToast } from "~/components/core/toast-notifications";
import { useDailyLimit } from "./conversation/store/use-daily-limit";

/** For what needs the message field. True if it is closed, and then it says so. */
export function useLimitNotice(): () => boolean {
  const limit = useDailyLimit();

  return useCallback(() => {
    if (!limit) return false;
    showInfoToast(
      `Today's limit is reached. It starts again ${limit.startsAgain}.`,
    );
    return true;
  }, [limit]);
}
