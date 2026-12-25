"use client";

import { Square } from "lucide-react";
import { focusComposer } from "../composer/composer-focus";
import { useConversationActions } from "../store/use-conversation-actions";

/** Always in the same place at the end of the thread while something runs. */
export function StopButton() {
  const { stop } = useConversationActions();

  return (
    <button
      type="button"
      aria-label="Stop"
      title="Stop"
      // Keeps the keyboard up, since what follows is usually asking differently
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
        void stop();
        // With the keyboard, the focus would be lost along with the button
        if (event.detail === 0) focusComposer();
      }}
      className="press group focus-visible:ring-ring flex size-11 items-center justify-center rounded-full transition-opacity duration-150 outline-none [--press-scale:0.9] focus-visible:ring-2 starting:opacity-0"
    >
      <span className="border-input text-foreground group-hover:bg-accent flex size-8 items-center justify-center rounded-full border transition-colors">
        <Square className="size-3 fill-current" />
      </span>
    </button>
  );
}
