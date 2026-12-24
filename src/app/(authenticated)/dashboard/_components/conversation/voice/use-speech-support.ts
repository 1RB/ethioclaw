"use client";

import { useSyncExternalStore } from "react";
import { isSpeechRecognitionSupported } from "./speech-recognition";

const subscribe = () => () => undefined;

/** False while rendering on the server, so hydration matches. */
export function useSpeechSupport(): boolean {
  return useSyncExternalStore(
    subscribe,
    isSpeechRecognitionSupported,
    () => false,
  );
}
