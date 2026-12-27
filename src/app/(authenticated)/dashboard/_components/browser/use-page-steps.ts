"use client";

import { useMemo, useRef } from "react";
import { trpc } from "~/clients/trpc";
import { getLiveView } from "./live-views";
import { StepQueue } from "./step-queue";

/** Sends what the user does on the page, one after the other. */
export function usePageSteps(
  messageId: string,
  onError: (error: unknown) => void,
): StepQueue {
  const act = trpc.browser.act.useMutation();
  const latestRef = useRef({ act: act.mutateAsync, onError });
  latestRef.current = { act: act.mutateAsync, onError };

  return useMemo(() => {
    const view = getLiveView(messageId);
    return new StepQueue(
      async (steps) => {
        const session = view.store.getState().state?.session;
        if (!session) return;
        view.setState(await latestRef.current.act({ session, steps }));
      },
      (error) => latestRef.current.onError(error),
    );
  }, [messageId]);
}
