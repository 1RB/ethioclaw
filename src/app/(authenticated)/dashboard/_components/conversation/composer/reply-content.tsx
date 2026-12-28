"use client";

import type { BubbleTarget } from "../contract";
import { getBubbleText } from "../actions/get-bubble-text";
import { describeFiles } from "../files/describe-files";
import { FileThumb } from "../files/file-thumb";
import { getTargetFiles } from "../files/get-target-files";
import { isPicture } from "../files/shown-file";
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
  const { messageId, approvalId, fileId } = target;
  const card = useConversation(({ cards }) =>
    approvalId ? cards[approvalId] : undefined,
  );
  const message = useConversation(({ messages }) =>
    messages.find(({ id }) => id === messageId),
  );
  // What the assistant sent has its own bubble, beside those with its words
  const files =
    message && (isMine || fileId) ? getTargetFiles(message, target) : [];
  const pictures = files.filter(isPicture);
  const [picture] = pictures;
  const [file] = files;
  const text =
    card?.title ??
    stripMarkdown(message && !fileId ? getBubbleText(message, target) : "")
      .trim()
      .slice(0, MAX_CHARS);
  const showsPicture = picture && !isShort;
  const showsFile = file && !picture && !isShort;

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
      {showsPicture && (
        <span className="relative mt-1 mb-1.5 flex w-fit items-end gap-2">
          <FileThumb file={picture} className="size-24 rounded-[0.875rem]" />
          {files.length > 1 && (
            <span className="text-detail opacity-75">+{files.length - 1}</span>
          )}
        </span>
      )}
      {showsFile && (
        <span className="-ml-1.5 flex items-center gap-2.5 py-0.5">
          <FileThumb file={file} className="size-9 rounded-[0.6875rem]" />
          <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">
            {describeFiles(files)}
          </span>
        </span>
      )}
      {(text || (!showsPicture && !showsFile)) && (
        <span
          className={cn(
            "[overflow-wrap:anywhere]",
            isShort
              ? "line-clamp-1"
              : files.length > 0
                ? "line-clamp-2 whitespace-pre-line"
                : "line-clamp-4 whitespace-pre-line",
          )}
        >
          {text || describeFiles(files) || "Message"}
        </span>
      )}
    </span>
  );
}
