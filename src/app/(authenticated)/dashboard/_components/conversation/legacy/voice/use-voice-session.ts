"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatStatus } from "ai";
import { isBusy } from "../is-busy";
import { VoiceSession, type VoiceState } from "./voice-session";

interface UseVoiceSessionParams {
  status: ChatStatus;
  /** The finished reply. Empty while the assistant is working. */
  reply: string;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function useVoiceSession({
  status,
  reply,
  onSend,
  onStop,
}: UseVoiceSessionParams) {
  const busy = isBusy(status);
  const [state, setState] = useState<VoiceState>({
    phase: busy ? "thinking" : "listening",
    heard: "",
    answer: "",
    problem: null,
  });
  const sessionRef = useRef<VoiceSession | null>(null);
  const latestRef = useRef({ busy, onSend });
  latestRef.current = { busy, onSend };

  useEffect(() => {
    const session = new VoiceSession({
      onChange: (change) => setState((prev) => ({ ...prev, ...change })),
      onHeard: (text) => latestRef.current.onSend(text),
    });
    sessionRef.current = session;
    if (latestRef.current.busy) session.wait();
    else session.listen();
    return () => session.end();
  }, []);

  // Wait for the assistant to start before taking "not busy" as "finished".
  const sawBusyRef = useRef(false);
  useEffect(() => {
    if (state.phase !== "thinking") {
      sawBusyRef.current = false;
    } else if (busy) {
      sawBusyRef.current = true;
    } else if (sawBusyRef.current) {
      sawBusyRef.current = false;
      if (status === "error") {
        sessionRef.current?.pause(
          "The reply didn't finish. Close this to retry it.",
        );
      } else {
        sessionRef.current?.speak(reply);
      }
    }
  }, [state.phase, busy, status, reply]);

  const handleTap = () => {
    const session = sessionRef.current;
    if (state.phase === "listening") {
      session?.finishTurn();
      return;
    }
    if (state.phase === "thinking") onStop();
    session?.listen();
  };

  return { ...state, handleTap };
}
