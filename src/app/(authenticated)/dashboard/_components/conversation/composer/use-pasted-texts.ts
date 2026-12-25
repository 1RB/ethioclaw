"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { LOCAL_KEY_PREFIX } from "../contract";

const pastedTexts = z.array(z.object({ id: z.string(), text: z.string() }));

export type PastedText = z.infer<typeof pastedTexts>[number];

const getKey = (instanceId: string) =>
  `${LOCAL_KEY_PREFIX}pasted:${instanceId}`;

function read(instanceId: string): PastedText[] {
  try {
    const saved = localStorage.getItem(getKey(instanceId));
    return saved ? pastedTexts.parse(JSON.parse(saved)) : [];
  } catch {
    return [];
  }
}

function write(instanceId: string, texts: PastedText[]): void {
  try {
    if (texts.length === 0) localStorage.removeItem(getKey(instanceId));
    else localStorage.setItem(getKey(instanceId), JSON.stringify(texts));
  } catch {
    // Full or blocked. It is still there until the page is closed
  }
}

/** Long texts beside the draft. Like the draft, they stay until they are sent. */
export function usePastedTexts(instanceId: string) {
  const [texts, setTexts] = useState<PastedText[]>([]);
  const [addedCount, setAddedCount] = useState(0);
  const latestRef = useRef<PastedText[]>([]);

  useEffect(() => {
    // Logged out, and what was kept has been cleared with everything else
    latestRef.current = instanceId ? read(instanceId) : [];
    setTexts(latestRef.current);
    if (!instanceId) return;
    // Another tab added or sent some. Without them, this one would undo that
    const follow = ({ key }: StorageEvent) => {
      if (key !== getKey(instanceId)) return;
      latestRef.current = read(instanceId);
      setTexts(latestRef.current);
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, [instanceId]);

  const change = useCallback(
    (next: PastedText[]) => {
      latestRef.current = next;
      setTexts(next);
      if (instanceId) write(instanceId, next);
    },
    [instanceId],
  );

  /** Returns its id. */
  const add = useCallback(
    (text: string) => {
      const id = crypto.randomUUID();
      change([...latestRef.current, { id, text }]);
      setAddedCount((count) => count + 1);
      return id;
    },
    [change],
  );

  /** Returns what puts it back. */
  const remove = useCallback(
    (id: string) => {
      const index = latestRef.current.findIndex((text) => text.id === id);
      const [removed] = latestRef.current.slice(index, index + 1);
      if (index >= 0) change(latestRef.current.filter((_, i) => i !== index));
      return () => {
        if (index >= 0 && removed) {
          const next = [...latestRef.current];
          next.splice(index, 0, removed);
          change(next);
        }
      };
    },
    [change],
  );

  const clear = useCallback(() => change([]), [change]);

  const hasAny = useCallback(() => latestRef.current.length > 0, []);

  return { texts, addedCount, add, remove, clear, hasAny };
}
