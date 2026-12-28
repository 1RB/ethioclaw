"use client";

import { Mic } from "lucide-react";
import { cn } from "~/lib/utils";
import { HoverActions } from "../actions/hover-actions";
import { MessageGestures } from "../actions/message-gestures";
import { MoreButton } from "../actions/more-button";
import { ReactionBadge } from "../actions/reaction-badge";
import type { ThreadItem } from "../contract";
import { getTargetFiles } from "../files/get-target-files";
import { MessageFiles } from "../files/message-files";
import { getBubbleClass } from "./bubble-shape";
import { hasReaction } from "./has-reaction";
import { MessageQuote } from "./message-quote";
import { MessageStatus } from "./message-status";
import { UserText } from "./user-text";

interface UserMessageProps {
  message: ThreadItem;
  isNew: boolean;
  isLast: boolean;
  joinsAbove: boolean;
  joinsBelow: boolean;
}

/** One of the user's messages. */
export function UserMessage({
  message,
  isNew,
  isLast,
  joinsAbove,
  joinsBelow,
}: UserMessageProps) {
  const { parts, quote, unsent, delivery } = message;

  if (unsent) {
    return (
      <div className="text-muted-foreground text-label py-1 text-center">
        <p>You unsent a message</p>
        {unsent.alreadyDone.map((text, i) => (
          <p key={i} className="break-words">
            Already done: {text}
          </p>
        ))}
      </div>
    );
  }

  const files = getTargetFiles(message, { bubbleKey: "" });
  const text = parts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n\n");
  const hasAudio = parts.some(({ type }) => type === "audio");
  const hasBubble = text !== "" || hasAudio;
  const isUnsent = delivery === "failed" || delivery === "held_back";

  return (
    <div className={cn("relative", hasReaction(message, "") && "pt-4")}>
      <div
        data-block
        className="group/bubble flex flex-row-reverse items-center gap-1"
      >
        <MessageGestures
          message={message}
          bubbleKey=""
          className={cn(
            "rounded-bubble flex max-w-[min(80%,34rem)] origin-bottom-right flex-col items-end gap-0.5",
            isNew && "animate-bubble-send",
          )}
        >
          {quote && <MessageQuote quote={quote} />}
          {files.length > 0 && (
            <div
              className={cn(
                "flex max-w-full flex-col items-end gap-0.5 transition-opacity duration-150",
                isUnsent && "opacity-60",
              )}
            >
              <MessageFiles
                files={files}
                side="me"
                joinsAbove={joinsAbove && !quote}
                joinsBelow={hasBubble || joinsBelow}
              />
            </div>
          )}
          {hasBubble && (
            <div
              className={cn(
                getBubbleClass({
                  side: "me",
                  joinsAbove: (joinsAbove && !quote) || files.length > 0,
                  joinsBelow,
                }),
                "text-bubble max-w-full transition-opacity duration-150",
                isUnsent && "opacity-60",
              )}
            >
              {text && <UserText messageId={message.id} text={text} />}
              {hasAudio && (
                <p className="text-detail flex items-center gap-1.5 opacity-75">
                  <Mic className="size-4" />
                  Voice message
                </p>
              )}
            </div>
          )}
          <ReactionBadge message={message} bubbleKey="" />
        </MessageGestures>
        <HoverActions message={message} bubbleKey="" />
      </div>
      <MessageStatus message={message} isLast={isLast} />
      <MoreButton message={message} />
    </div>
  );
}
