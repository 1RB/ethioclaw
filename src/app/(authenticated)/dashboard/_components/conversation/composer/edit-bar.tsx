"use client";

import { Pencil, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { getDoneInTurn } from "../get-done-in-turn";
import { useConversation } from "../store/use-conversation";

interface EditBarProps {
  messageId: string;
  /** For the field to refer to. */
  id: string;
  onClose: () => void;
}

/** Says that a message is being edited, and what that can no longer undo. */
export function EditBar({ messageId, id, onClose }: EditBarProps) {
  const done = useConversation(
    useShallow(({ messages }) => getDoneInTurn(messages, messageId).done),
  );
  const uncertain = useConversation(
    useShallow(({ messages }) => getDoneInTurn(messages, messageId).uncertain),
  );

  return (
    <div className="bg-accent/70 m-1.5 mb-0 flex items-center gap-3 rounded-[1.125rem] pl-3.5 transition-opacity duration-120 starting:opacity-0">
      <Pencil aria-hidden className="text-muted-foreground size-4 shrink-0" />
      <div id={id} className="text-detail min-w-0 flex-1 py-1">
        <p className="font-semibold">Editing</p>
        <div role="status">
          {done.length > 0 && (
            <p className="break-words">
              Already done: {done.join("; ")}. Editing won&apos;t undo it.
            </p>
          )}
          {uncertain.length > 0 && (
            <p className="break-words">
              May have gone through: {uncertain.join("; ")}.
            </p>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label="Cancel editing"
        // Keeps the keyboard up
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClose}
        className="press text-muted-foreground hover:text-foreground focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
      >
        <X className="size-5" />
      </button>
    </div>
  );
}
