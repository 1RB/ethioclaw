"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LOCAL_KEY_PREFIX } from "../contract";
import { joinText } from "./join-text";

const SAVE_AFTER_MS = 300;

function getKey(instanceId: string): string {
  return `${LOCAL_KEY_PREFIX}draft:${instanceId}`;
}

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function write(key: string, text: string): void {
  try {
    if (text) localStorage.setItem(key, text);
    else localStorage.removeItem(key);
  } catch {
    // Full or blocked. The text is still in the field
  }
}

/** Unsent text, kept in this browser for one assistant until it is sent. */
export function useDraft(instanceId: string) {
  const [text, setText] = useState("");
  const latestRef = useRef("");
  const isKnownRef = useRef(false);
  const pendingRef = useRef<{ key: string; text: string } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const save = useCallback(() => {
    clearTimeout(timerRef.current);
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (pending) write(pending.key, pending.text);
  }, []);

  useEffect(() => {
    if (!instanceId) {
      // Logged out: what was typed last mustn't be written after all was cleared.
      clearTimeout(timerRef.current);
      pendingRef.current = null;
      if (isKnownRef.current) {
        latestRef.current = "";
        setText("");
      }
      return;
    }
    isKnownRef.current = true;
    // What was typed before this was known goes first.
    latestRef.current ||= read(getKey(instanceId));
    setText(latestRef.current);
  }, [instanceId]);

  useEffect(() => {
    // Phones close a page without any other sign.
    document.addEventListener("visibilitychange", save);
    window.addEventListener("pagehide", save);
    return () => {
      document.removeEventListener("visibilitychange", save);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [save]);

  const change = useCallback(
    (next: string) => {
      latestRef.current = next;
      setText(next);
      if (!instanceId) return;
      pendingRef.current = { key: getKey(instanceId), text: next };
      clearTimeout(timerRef.current);
      // An empty field is a message that was just sent, which mustn't come back.
      if (next) timerRef.current = setTimeout(save, SAVE_AFTER_MS);
      else save();
    },
    [instanceId, save],
  );

  /** For text that arrives on its own, faster than the field is redrawn. */
  const append = useCallback(
    (addition: string) => change(joinText(latestRef.current, addition)),
    [change],
  );

  /** Words to go on from, so the space after them stays. Twice is once. */
  const prefill = useCallback(
    (words: string) => {
      const before = latestRef.current.trimEnd();
      const space = words.endsWith(" ") ? " " : "";
      const isThere = before.endsWith(words.trim());
      change((isThere ? before : joinText(before, words)) + space);
    },
    [change],
  );

  const getLatest = useCallback(() => latestRef.current, []);

  return { text, change, append, prefill, getLatest };
}
