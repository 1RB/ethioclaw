"use client";

import Image from "next/image";
import type { BubbleTarget } from "../contract";
import { getBubbleText } from "../actions/get-bubble-text";
import { getBubbleClass } from "../message/bubble-shape";
import { useConversation } from "../store/use-conversation";
import { stripMarkdown } from "../voice/to-speech";
import { cn } from "~/lib/utils";

const MAX_CHARS = 600;

interface ReplyContentProps {
  target: BubbleTarget;
  isMine: boolean;
  /** One line only, so that it leaves the thread in sight. */
  isShort: boolean;
}

/** The message being answered, in the colours and the shape it has in the thread. */
export function ReplyContent({ target, isMine, isShort }: ReplyContentProps) {
  const { messageId, approvalId } = target;
  const card = useConversation(({ cards }) =>
    approvalId ? cards[approvalId] : undefined,
  );
  const message = useConversation(({ messages }) =>
    messages.find(({ id }) => id === messageId),
  );
  const images =
    message?.parts.flatMap((part) => (part.type === "image" ? [part] : [])) ??
    [];
  const [image] = images;
  const text =
    card?.title ??
    stripMarkdown(message ? getBubbleText(message, target) : "")
      .trim()
      .slice(0, MAX_CHARS);
  const showsImage = image && !isShort;

  return (
    <span
      className={cn(
        getBubbleClass({
          side: isMine ? "me" : "them",
          joinsAbove: false,
          joinsBelow: false,
        }),
        "text-bubble shadow-overlay block max-h-[max(2.5rem,calc(var(--shell-height,100dvh)-var(--composer,4rem)-4.75rem-env(safe-area-inset-top)))] overflow-hidden",
        approvalId && "bg-popover border-border border",
      )}
    >
      {showsImage && (
        <span className="relative mt-1 mb-1.5 flex w-fit items-end gap-2">
          <Image
            src={image.url}
            alt=""
            width={96}
            height={96}
            unoptimized
            className="size-24 rounded-[0.875rem] object-cover"
          />
          {images.length > 1 && (
            <span className="text-detail opacity-75">+{images.length - 1}</span>
          )}
        </span>
      )}
      {(text || !showsImage) && (
        <span
          className={cn(
            "[overflow-wrap:anywhere]",
            isShort
              ? "line-clamp-1"
              : showsImage
                ? "line-clamp-2 whitespace-pre-line"
                : "line-clamp-4 whitespace-pre-line",
          )}
        >
          {text || "Photo"}
        </span>
      )}
    </span>
  );
}
