"use client";

import { useEffect, useState } from "react";

const STARTLED_MS = 800;

/** True for a moment, from when `isOn` becomes true. Not if it was on from the start. */
export function useStartle(isOn: boolean): boolean {
  const [wasOn, setWasOn] = useState(isOn);
  const [isStartled, setIsStartled] = useState(false);
  if (isOn !== wasOn) {
    setWasOn(isOn);
    setIsStartled(isOn);
  }

  useEffect(() => {
    if (!isStartled) return;
    const timer = setTimeout(() => setIsStartled(false), STARTLED_MS);
    return () => clearTimeout(timer);
  }, [isStartled]);

  return isStartled;
}
