"use client";

import { useEffect, useRef, useState } from "react";
import { VoiceSession, type VoiceState } from "./voice-session";
import type { VoiceTurn } from "./get-voice-turn";

const NO_REPLY_MS = 1000;

interface UseVoiceSessionParams extends VoiceTurn {
  onSend: (text: string) => void;
  onStop: () => void;
}

export function useVoiceSession({
  isBusy,
  reply,
  problem,
  onSend,
  onStop,
}: UseVoiceSessionParams) {
  const [state, setState] = useState<VoiceState>({
    phase: isBusy ? "thinking" : "listening",
    heard: "",
    answer: "",
    problem: null,
    isDeaf: false,
  });
  const sessionRef = useRef<VoiceSession | null>(null);
  const latestRef = useRef({ isBusy, onSend });
  latestRef.current = { isBusy, onSend };

  useEffect(() => {
    const session = new VoiceSession({
      onChange: (change) => setState((prev) => ({ ...prev, ...change })),
      onHeard: (text) => latestRef.current.onSend(text),
    });
    sessionRef.current = session;
    if (latestRef.current.isBusy) session.wait();
    else session.listen();
    return () => session.end();
  }, []);

  // Between hearing and sending nothing is busy yet, which isn't "finished".
  const sawBusyRef = useRef(false);
  useEffect(() => {
    if (state.phase !== "thinking") {
      sawBusyRef.current = false;
    } else if (isBusy) {
      sawBusyRef.current = true;
    } else if (problem) {
      sessionRef.current?.pause(problem);
    } else if (sawBusyRef.current) {
      // Nothing said back can also mean that the reply is still on its way here.
      const timer = setTimeout(
        () => {
          sawBusyRef.current = false;
          sessionRef.current?.speak(reply);
        },
        reply ? 0 : NO_REPLY_MS,
      );
      return () => clearTimeout(timer);
    }
  }, [state.phase, isBusy, problem, reply]);

  const handleTap = () => {
    const session = sessionRef.current;
    if (state.phase === "listening") {
      session?.finishTurn();
      return;
    }
    if (state.phase === "thinking") onStop();
    session?.listen();
  };

  return {
    ...state,
    // While offline it goes on waiting, and says why.
    problem: state.problem ?? (state.phase === "thinking" ? problem : null),
    handleTap,
  };
}
