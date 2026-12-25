"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "~/lib/utils";
import { findBubble, getRestingRect } from "../actions/bubble-element";
import { getBubbleText } from "../actions/get-bubble-text";
import type { BubbleTarget } from "../contract";
import { getBubbleClass } from "../message/bubble-shape";
import { useConversation } from "../store/use-conversation";
import { GLIDE, hasReducedMotion } from "../thread/glide";
import { stripMarkdown } from "../voice/to-speech";

const MAX_CHARS = 600;

interface ReplyPreviewProps {
  /** What is being answered, or null. */
  target: BubbleTarget | null;
  /** For the field to refer to. */
  id: string;
}

/**
 * The message being answered, right above the field. It comes from its place in
 * the thread, and fades where it is. It takes no room, so the thread keeps still.
 */
export function ReplyPreview({ target, id }: ReplyPreviewProps) {
  // The last one stays for as long as it fades
  const [shown, setShown] = useState(target);
  if (target && target !== shown) setShown(target);
  const ref = useRef<HTMLDivElement>(null);
  const isMine = useConversation(
    ({ messages }) =>
      messages.find(({ id }) => id === shown?.messageId)?.role === "user",
  );
  const text = useConversation(({ messages, cards }) => {
    if (!shown) return "";
    if (shown.approvalId) return cards[shown.approvalId]?.title ?? "";
    const message = messages.find(({ id }) => id === shown.messageId);
    const words = message ? getBubbleText(message, shown) : "";
    return stripMarkdown(words).trim().slice(0, MAX_CHARS) || "Photo";
  });

  useLayoutEffect(() => {
    const element = ref.current;
    const bubble = target && findBubble(target);
    if (!element || !bubble || hasReducedMotion()) return;
    const from = getRestingRect(bubble);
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

  if (!shown) return null;
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-full flex pb-2",
        isMine && "justify-end",
        !target &&
          "invisible opacity-0 transition-[opacity,visibility] duration-120",
      )}
    >
      <div
        ref={ref}
        id={target ? id : undefined}
        className={cn(
          getBubbleClass({
            side: isMine ? "me" : "them",
            joinsAbove: false,
            joinsBelow: false,
          }),
          "text-bubble max-h-[calc(var(--shell-height,100dvh)-var(--composer,4rem)-1rem)] overflow-hidden",
          isMine
            ? "max-w-[min(80%,34rem)]"
            : "bg-popover max-w-[min(100%-2.75rem,40rem)]",
        )}
      >
        <span className="sr-only">Replying to: </span>
        <p className="line-clamp-6 [overflow-wrap:anywhere] whitespace-pre-line">
          {text}
        </p>
      </div>
    </div>
  );
}
