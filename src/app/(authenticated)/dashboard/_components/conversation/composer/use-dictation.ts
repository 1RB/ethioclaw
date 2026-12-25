"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createRecognition,
  describeSpeechError,
  type Recognition,
} from "../voice/speech-recognition";

/** A press meant to end it can come just after it ended by itself. */
const LATE_PRESS_MS = 400;

/** Turns speech into text. `onText` gets each finished phrase. */
export function useDictation(onText: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const interimRef = useRef("");
  const isStoppingRef = useRef(false);
  const endedAtRef = useRef(-Infinity);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  /** Drops anything not yet delivered. */
  const cancel = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.abort();
    setIsListening(false);
    interimRef.current = "";
    setInterim("");
  }, []);

  /** Ends at once and keeps the words that were still being worked out. */
  const finish = useCallback(() => {
    const words = interimRef.current;
    cancel();
    if (words) onTextRef.current(words);
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  const start = () => {
    if (performance.now() - endedAtRef.current < LATE_PRESS_MS) return;
    cancel();
    isStoppingRef.current = false;
    const recognition = createRecognition();
    if (!recognition) return;
    recognitionRef.current = recognition;
    setProblem(null);

    recognition.onresult = ({ results, resultIndex }) => {
      if (recognitionRef.current !== recognition) return;
      let pending = "";
      for (const result of Array.from(results).slice(resultIndex)) {
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) onTextRef.current(transcript);
        else pending += transcript;
      }
      interimRef.current = pending;
      setInterim(pending);
    };
    recognition.onerror = ({ error }) => {
      if (recognitionRef.current === recognition) {
        setProblem(describeSpeechError(error));
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      if (!isStoppingRef.current) endedAtRef.current = performance.now();
      // Safari can end without finalising the last phrase.
      finish();
    };

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setProblem(describeSpeechError("unknown"));
    }
  };

  const stop = () => {
    isStoppingRef.current = true;
    recognitionRef.current?.stop();
  };

  const clearProblem = () => setProblem(null);

  return {
    isListening,
    interim,
    problem,
    start,
    stop,
    finish,
    cancel,
    clearProblem,
  };
}
