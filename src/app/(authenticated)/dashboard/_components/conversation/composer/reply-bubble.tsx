"use client";

import { useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "~/lib/utils";
import { findBubble, getRestingRect } from "../actions/bubble-element";
import type { BubbleTarget } from "../contract";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";
import { GLIDE, hasReducedMotion } from "../thread/glide";
import { endReply, takeReplyOrigin } from "./composer-focus";
import { ReplyContent } from "./reply-content";

interface ReplyBubbleProps {
  target: BubbleTarget;
  /** The veil is away, and the thread shows where the message stands. */
  isPeeking: boolean;
  assistantName: string;
  /** For the field to refer to. */
  id: string;
}

/**
 * The message being answered, floating right above the field. It comes from its
 * place in the thread and takes no room, so the thread keeps still. A tap shows
 * it in the thread, and another one brings the focus back.
 */
export function ReplyBubble({
  target,
  isPeeking,
  assistantName,
  id,
}: ReplyBubbleProps) {
  const { jumpTo } = useConversationActions();
  const ref = useRef<HTMLButtonElement>(null);
  const isMine = useConversation(
    ({ messages }) =>
      messages.find((message) => message.id === target.messageId)?.role ===
      "user",
  );

  useLayoutEffect(() => {
    const element = ref.current;
    const bubble = findBubble(target);
    const from = takeReplyOrigin() ?? (bubble && getRestingRect(bubble));
    if (!element || !from || hasReducedMotion()) return;
    const to = element.getBoundingClientRect();
    const x = isMine ? from.right - to.right : from.left - to.left;
    element.animate(
      {
        transform: [
          `translate(${x}px, ${from.bottom - to.bottom}px)`,
          "translate(0, 0)",
        ],
      },
      GLIDE,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as it comes
  }, [target]);

  const setPeeking = (next: boolean) =>
    useComposerUi.setState({
      mode: { type: "reply", target, isPeeking: next },
    });

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-full flex items-center gap-1 pb-2 transition-opacity duration-120 starting:opacity-0",
        isMine && "flex-row-reverse",
      )}
    >
      <button
        ref={ref}
        type="button"
        aria-pressed={isPeeking}
        // Keeps the keyboard up
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          setPeeking(!isPeeking);
          if (!isPeeking) void jumpTo(target);
        }}
        className={cn(
          "rounded-bubble focus-visible:ring-ring pointer-events-auto min-w-0 text-left outline-none focus-visible:ring-2",
          isMine ? "max-w-[min(80%,34rem)]" : "max-w-[min(100%-3.5rem,40rem)]",
        )}
      >
        <span id={id}>
          <span className="sr-only">
            Replying to {isMine ? "you" : assistantName}:{" "}
          </span>
          <ReplyContent target={target} isMine={isMine} isShort={isPeeking} />
        </span>
        <span className="sr-only">
          {isPeeking ? "Back to the reply" : "Show it in the conversation"}
        </span>
      </button>
      <button
        type="button"
        aria-label="Cancel reply"
        onMouseDown={(event) => event.preventDefault()}
        onClick={endReply}
        className="press group/cancel pointer-events-auto flex size-11 shrink-0 items-center justify-center rounded-full outline-none"
      >
        <span className="bg-popover text-muted-foreground group-hover/cancel:text-foreground group-focus-visible/cancel:ring-ring border-border flex size-8 items-center justify-center rounded-full border shadow-xs group-focus-visible/cancel:ring-2">
          <X className="size-4" />
        </span>
      </button>
    </div>
  );
}
