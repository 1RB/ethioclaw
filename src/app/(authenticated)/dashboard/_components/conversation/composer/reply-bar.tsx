"use client";

import { X } from "lucide-react";
import { getBubbleText } from "../actions/get-bubble-text";
import type { BubbleTarget } from "../contract";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";
import { stripMarkdown } from "../voice/to-speech";

const MAX_CHARS = 200;

interface ReplyBarProps {
  target: BubbleTarget;
  assistantName: string;
  /** For the field to refer to. */
  id: string;
  onClose: () => void;
}

/** What is being answered, at the top of the field. A tap shows it in the thread. */
export function ReplyBar({
  target,
  assistantName,
  id,
  onClose,
}: ReplyBarProps) {
  const { jumpTo } = useConversationActions();
  const isMine = useConversation(
    ({ messages }) =>
      messages.find(({ id }) => id === target.messageId)?.role === "user",
  );
  const text = useConversation(({ messages, cards }) => {
    if (target.approvalId) return cards[target.approvalId]?.title ?? "";
    const message = messages.find(({ id }) => id === target.messageId);
    const words = message ? getBubbleText(message, target) : "";
    return stripMarkdown(words).trim().slice(0, MAX_CHARS) || "Photo";
  });

  return (
    <div className="bg-accent/70 m-1.5 mb-0 flex items-center gap-1 rounded-[1.125rem] transition-opacity duration-120 starting:opacity-0">
      <button
        type="button"
        // Keeps the keyboard up
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => void jumpTo(target)}
        className="focus-visible:ring-ring flex min-h-13 min-w-0 flex-1 items-center gap-2.5 rounded-[1.125rem] py-1.5 pl-3 text-left outline-none focus-visible:ring-2"
      >
        <span
          aria-hidden
          className="bg-signal w-0.75 shrink-0 self-stretch rounded-full"
        />
        <span id={id} className="text-detail min-w-0 flex-1">
          <span className="text-signal block truncate font-semibold">
            <span className="sr-only">Replying to </span>
            {isMine ? "You" : assistantName}
          </span>
          <span className="text-muted-foreground block truncate">{text}</span>
        </span>
      </button>
      <button
        type="button"
        aria-label="Cancel reply"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClose}
        className="press text-muted-foreground hover:text-foreground focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
      >
        <X className="size-5" />
      </button>
    </div>
  );
}
