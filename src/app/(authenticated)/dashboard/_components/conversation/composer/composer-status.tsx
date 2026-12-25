"use client";

import { useEffect, useRef, useState } from "react";

interface ComposerStatusProps {
  isListening: boolean;
  imageCount: number;
  pendingCount: number;
  pastedCount: number;
  /** How often one was pasted, unlike those that were kept from before. */
  addedCount: number;
}

const photos = (count: number) =>
  `${count} ${count === 1 ? "photo" : "photos"}`;

/** Tells a screen reader what changed in the field without being typed. */
export function ComposerStatus(now: ComposerStatusProps) {
  const { isListening, imageCount, pendingCount, pastedCount, addedCount } =
    now;
  const beforeRef = useRef(now);
  const [text, setText] = useState("");

  useEffect(() => {
    const before = beforeRef.current;
    beforeRef.current = {
      isListening,
      imageCount,
      pendingCount,
      pastedCount,
      addedCount,
    };
    if (addedCount > before.addedCount) {
      setText(
        `${pastedCount} pasted ${pastedCount === 1 ? "text" : "texts"} added`,
      );
    } else if (isListening !== before.isListening) {
      setText(isListening ? "Listening" : "Stopped listening");
    } else if (
      pastedCount < before.pastedCount ||
      imageCount < before.imageCount
    ) {
      // So that the next one is a change, and gets announced
      setText("");
    } else if (pendingCount > before.pendingCount) {
      setText(`Preparing ${photos(pendingCount)}`);
    } else if (imageCount > before.imageCount) {
      setText(`${photos(imageCount)} added`);
    }
  }, [isListening, imageCount, pendingCount, pastedCount, addedCount]);

  return (
    <p role="status" className="sr-only">
      {text}
    </p>
  );
}
