"use client";

import { useEffect, useRef, useState } from "react";

const SHOWN_MS = 2000;

/** Says for a moment that something was copied. */
export function useCopied() {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    [],
  );

  const showCopied = () => {
    setIsCopied(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsCopied(false), SHOWN_MS);
  };

  return { isCopied, showCopied };
}
