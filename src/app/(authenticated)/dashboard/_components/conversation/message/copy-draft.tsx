"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { SwapText } from "~/components/core/swap-text";
import { showErrorToast } from "~/components/core/toast-notifications";

interface CopyDraftProps {
  text: string;
}

/** Below words that are meant to be sent somewhere else. */
export function CopyDraft({ text }: CopyDraftProps) {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      showErrorToast("Couldn't copy. Select the text and copy it instead.");
      return;
    }
    setIsCopied(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsCopied(false), 2000);
  };

  const Icon = isCopied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="press bg-background text-foreground focus-visible:ring-ring text-detail relative mt-2 mb-1 flex h-8 items-center gap-1.5 rounded-full px-3 font-medium outline-none after:absolute after:-inset-x-1 after:-inset-y-1.5 focus-visible:ring-2"
    >
      <Icon className="size-3.5" />
      {/* Wide enough for both */}
      <span aria-live="polite" className="grid min-w-[3.25em]">
        <SwapText text={isCopied ? "Copied" : "Copy"} align="center" />
      </span>
    </button>
  );
}
