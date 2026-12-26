"use client";

import { useCallback } from "react";
import { flushSync } from "react-dom";
import { prefillComposer } from "./conversation/composer/composer-focus";
import { useShell } from "./shell/shell-context";
import { useLimitNotice } from "./use-limit-notice";

/** Puts words in the message field for someone to finish. Nothing is sent. */
export function usePrefill(): (text: string) => void {
  const { isThreadCovered, goBack } = useShell();
  const isClosed = useLimitNotice();

  return useCallback(
    (text: string) => {
      if (isClosed()) return;
      // The thread has to be there inside the tap, for the keyboard to come up
      if (isThreadCovered) flushSync(goBack);
      prefillComposer(text);
    },
    [goBack, isClosed, isThreadCovered],
  );
}
