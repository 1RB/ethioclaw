"use client";

import { Pencil, Reply, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { getBubbleText } from "../actions/get-bubble-text";
import type { BubbleTarget, ComposerState } from "../contract";
import { getDoneInTurn } from "../get-done-in-turn";
import { useConversation } from "../store/use-conversation";
import { stripMarkdown } from "../voice/to-speech";

interface ComposerBarProps {
  bar: NonNullable<ComposerState["bar"]>;
  target: BubbleTarget;
  /** For the field to refer to. */
  id: string;
  onClose: () => void;
}

/** What is being edited or replied to, and what an edit can no longer undo. */
export function ComposerBar({ bar, target, id, onClose }: ComposerBarProps) {
  const isEdit = bar === "edit";
  const isMine = useConversation(
    ({ messages }) =>
      messages.find(({ id }) => id === target.messageId)?.role === "user",
  );
  const excerpt = useConversation(({ messages, cards }) => {
    if (isEdit) return "";
    if (target.approvalId) return cards[target.approvalId]?.title ?? "";
    const message = messages.find(({ id }) => id === target.messageId);
    const text = message ? getBubbleText(message, target) : "";
    return stripMarkdown(text).replace(/\s+/g, " ").slice(0, 200) || "Photo";
  });
  const done = useConversation(
    useShallow(({ messages }) =>
      isEdit ? getDoneInTurn(messages, target.messageId).done : [],
    ),
  );
  const uncertain = useConversation(
    useShallow(({ messages }) =>
      isEdit ? getDoneInTurn(messages, target.messageId).uncertain : [],
    ),
  );
  const Icon = isEdit ? Pencil : Reply;

  return (
    <div className="border-border flex items-center gap-3 border-b py-0.5 pl-4 transition-opacity duration-120 starting:opacity-0">
      <Icon aria-hidden className="text-muted-foreground size-4 shrink-0" />
      <div id={id} className="text-detail min-w-0 flex-1 py-1">
        <p className="font-semibold">
          {isEdit
            ? "Editing"
            : isMine
              ? "Replying to yourself"
              : "Replying to this"}
        </p>
        {excerpt && <p className="text-muted-foreground truncate">{excerpt}</p>}
        {isEdit && (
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
        )}
      </div>
      <button
        type="button"
        aria-label={isEdit ? "Cancel editing" : "Cancel reply"}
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
