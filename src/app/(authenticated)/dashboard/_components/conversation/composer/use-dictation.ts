"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { hasReducedMotion } from "../thread/glide";
import {
  createRecognition,
  describeSpeechError,
  type Recognition,
} from "../voice/speech-recognition";

/** A press meant to end it can come just after it ended by itself. */
const LATE_PRESS_MS = 400;

/** Some browsers don't say when speech ends, so new words count for this long. */
const HEARING_MS = 800;
const PULSE_MS = 240;

/**
 * Turns speech into text. `onText` gets each finished phrase. The ring shows only
 * what the browser reports: speech, and a pulse for words that came in.
 */
export function useDictation(
  onText: (text: string) => void,
  ringRef: RefObject<HTMLElement | null>,
) {
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const interimRef = useRef("");
  const isStoppingRef = useRef(false);
  const endedAtRef = useRef(-Infinity);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  const hearingTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pulsedAtRef = useRef(-Infinity);

  const showHearing = (isHearing: boolean) => {
    clearTimeout(hearingTimerRef.current);
    ringRef.current?.toggleAttribute("data-hearing", isHearing);
  };

  const pulse = () => {
    showHearing(true);
    hearingTimerRef.current = setTimeout(() => showHearing(false), HEARING_MS);
    const now = performance.now();
    if (now - pulsedAtRef.current < PULSE_MS || hasReducedMotion()) return;
    pulsedAtRef.current = now;
    ringRef.current?.animate({ scale: [1.2, 1.32, 1.2] }, PULSE_MS);
  };

  /** Drops anything not yet delivered. */
  const cancel = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.abort();
    clearTimeout(hearingTimerRef.current);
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

    recognition.onspeechstart = () => showHearing(true);
    recognition.onspeechend = () => showHearing(false);
    recognition.onresult = ({ results, resultIndex }) => {
      if (recognitionRef.current !== recognition) return;
      pulse();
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
