"use client";

import { useEffect, useRef, useState } from "react";

interface ComposerStatusProps {
  isListening: boolean;
  fileCount: number;
  pendingCount: number;
  pastedCount: number;
  /** How often one was pasted, unlike those that were kept from before. */
  addedCount: number;
}

const files = (count: number) => `${count} ${count === 1 ? "file" : "files"}`;

/** Tells a screen reader what changed in the field without being typed. */
export function ComposerStatus(now: ComposerStatusProps) {
  const { isListening, fileCount, pendingCount, pastedCount, addedCount } = now;
  const beforeRef = useRef(now);
  const [text, setText] = useState("");

  useEffect(() => {
    const before = beforeRef.current;
    beforeRef.current = {
      isListening,
      fileCount,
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
      fileCount < before.fileCount
    ) {
      // So that the next one is a change, and gets announced
      setText("");
    } else if (pendingCount > before.pendingCount) {
      setText(`Uploading ${files(pendingCount)}`);
    } else if (fileCount > before.fileCount) {
      setText(`${files(fileCount)} added`);
    }
  }, [isListening, fileCount, pendingCount, pastedCount, addedCount]);

  return (
    <p role="status" className="sr-only">
      {text}
    </p>
  );
}
