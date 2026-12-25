"use client";

import { useEffect, useReducer, useState } from "react";
import { chatReducer, getLines, INITIAL_STATE } from "./chat-state";

/** Long enough to send a second message before the reply. */
const DOTS_MS = 400;
const LABEL_MS = 1_100;
const ANSWER_MS = 2_300;
export const SETTLE_MS = 700;

export type Phase = "idle" | "dots" | "label";

export function useSampleChat() {
  const [state, dispatch] = useReducer(chatReducer, INITIAL_STATE);
  const [phase, setPhase] = useState<Phase>("idle");
  const { items, cues } = state;
  const isWorking = items.some(
    (item) => item.kind === "card" && item.status === "working",
  );

  // A newer message starts the wait over, and both get one answer.
  useEffect(() => {
    if (cues.length === 0) {
      setPhase("idle");
      return;
    }
    const timers = [
      setTimeout(
        () => setPhase((now) => (now === "idle" ? "dots" : now)),
        DOTS_MS,
      ),
      setTimeout(() => setPhase("label"), LABEL_MS),
      setTimeout(() => dispatch({ type: "answer" }), ANSWER_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [cues]);

  useEffect(() => {
    if (!isWorking) return;
    const timer = setTimeout(() => dispatch({ type: "settle" }), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [isWorking]);

  const looksUp = cues.includes("rest");
  return {
    items,
    phase: cues.length === 0 ? "idle" : phase,
    label: phase === "label" && looksUp ? "Checking Google Calendar" : null,
    lines: getLines(state),
    isAnswering: cues.length > 0,
    isWaiting: cues.length > 0 || isWorking,
    dispatch,
  };
}
