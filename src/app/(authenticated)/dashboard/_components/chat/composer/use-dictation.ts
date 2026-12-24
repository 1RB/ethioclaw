"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createRecognition,
  describeSpeechError,
  type Recognition,
} from "../voice/speech-recognition";

/** Turns speech into text. `onText` gets each finished phrase. */
export function useDictation(onText: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  /** Drops anything not yet delivered. */
  const cancel = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.abort();
    setIsListening(false);
    setInterim("");
  }, []);

  useEffect(() => cancel, [cancel]);

  const start = () => {
    cancel();
    const recognition = createRecognition();
    if (!recognition) return;
    recognitionRef.current = recognition;
    setProblem(null);

    let pending = "";
    recognition.onresult = ({ results, resultIndex }) => {
      if (recognitionRef.current !== recognition) return;
      pending = "";
      for (const result of Array.from(results).slice(resultIndex)) {
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) onTextRef.current(transcript);
        else pending += transcript;
      }
      setInterim(pending);
    };
    recognition.onerror = ({ error }) => {
      if (recognitionRef.current === recognition) {
        setProblem(describeSpeechError(error));
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      // Safari can end without finalising the last phrase.
      if (pending) onTextRef.current(pending);
      setInterim("");
      setIsListening(false);
    };

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setProblem(describeSpeechError("unknown"));
    }
  };

  const stop = () => recognitionRef.current?.stop();

  return { isListening, interim, problem, start, stop, cancel };
}
