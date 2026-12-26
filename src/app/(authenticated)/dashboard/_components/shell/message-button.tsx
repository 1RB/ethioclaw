"use client";

import { flushSync } from "react-dom";
import { focusComposer } from "../conversation/composer/composer-focus";
import { useConversation } from "../conversation/store/use-conversation";
import { useShell } from "./shell-context";

/**
 * Where the message field is in the thread, so a tap goes on right there. Wide
 * screens have the field itself beside the door.
 */
export function MessageButton({ assistantName }: { assistantName: string }) {
  const { goBack } = useShell();
  const step = useConversation(({ run }) => run?.label ?? null);

  return (
    <div className="shrink-0 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
      <button
        type="button"
        onClick={() => {
          // The thread has to be there inside the tap, for the keyboard to come up
          flushSync(goBack);
          focusComposer();
        }}
        className="press glass rounded-field text-bubble text-muted-foreground focus-visible:ring-ring mx-auto flex h-12 w-full max-w-2xl items-center px-5 text-left outline-none [--press-scale:0.99] focus-visible:ring-2"
      >
        <span className="truncate">{step ?? `Message ${assistantName}`}</span>
      </button>
    </div>
  );
}
