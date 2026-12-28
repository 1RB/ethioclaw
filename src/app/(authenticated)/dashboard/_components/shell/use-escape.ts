"use client";

import { useEffect, useRef } from "react";

/** Something is open on top, or typed words would be lost. */
function hasOwnUse(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.isComposing) return true;
  const { target } = event;
  return (
    (target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement) &&
    target.matches("textarea, input:not([type=radio], [type=checkbox])")
  );
}

/** Escape, unless the focus is in a text field or a dialog takes it. */
export function useEscape(isActive: boolean, onEscape: () => void): void {
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!isActive) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || hasOwnUse(event)) return;
      event.preventDefault();
      onEscapeRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActive]);
}
