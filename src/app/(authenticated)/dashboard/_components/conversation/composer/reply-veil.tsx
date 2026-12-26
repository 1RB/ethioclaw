"use client";

import { useRef } from "react";
import { cn } from "~/lib/utils";
import { useComposerUi } from "../store/use-composer-ui";
import { endReply } from "./composer-focus";

/**
 * Takes the thread out of focus while one message of it is answered. A tap ends
 * the reply and leaves the words in the field.
 */
export function ReplyVeil() {
  const isOpen = useComposerUi(
    ({ mode }) => mode.type === "reply" && !mode.isPeeking,
  );
  // The finger that swiped to reply lifts here, too
  const isPressedRef = useRef(false);

  return (
    <div
      aria-hidden
      // Keeps the keyboard up
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={() => {
        isPressedRef.current = true;
      }}
      onClick={() => {
        if (isPressedRef.current) endReply();
        isPressedRef.current = false;
      }}
      className={cn(
        "focus-veil absolute inset-0 z-20 touch-none transition-[opacity,visibility]",
        isOpen ? "duration-200" : "invisible opacity-0 duration-140",
      )}
    />
  );
}
