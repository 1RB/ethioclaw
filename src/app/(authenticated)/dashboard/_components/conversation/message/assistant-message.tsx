"use client";

import { useState } from "react";
import { cn } from "~/lib/utils";
import { MoreButton } from "../actions/more-button";
import { ReactionBadge } from "../actions/reaction-badge";
import { useConversation } from "../store/use-conversation";
import type { ThreadItem } from "../contract";
import type { ReplyBlock as Block } from "./get-reply-blocks";
import { getRunNote } from "./get-run-note";
import { getWorkSummary } from "./get-work-summary";
import { hasReaction } from "./has-reaction";
import { ReplyBlock } from "./reply-block";
import { RunNote } from "./run-note";
import { TextBubble } from "./text-bubble";
import { WorkSummary } from "./work-summary";

interface AssistantMessageProps {
  message: ThreadItem;
  blocks: Block[];
  isNew: boolean;
  joinsAbove: boolean;
  joinsBelow: boolean;
}

/** One reply: its bubbles, cards and receipts, and how it ended. */
export function AssistantMessage({
  message,
  blocks,
  isNew,
  joinsAbove,
  joinsBelow,
}: AssistantMessageProps) {
  const isRunning = message.runStatus === "running";
  const summary = isRunning ? null : getWorkSummary(message);
  const isStopping = useConversation(
    ({ stopping }) => isRunning && stopping?.replyId === message.id,
  );
  const note = isRunning ? null : getRunNote(message, blocks.length === 0);
  const hasNote = isStopping || note !== null;
  // Two footnotes for one reply would be one too many
  const isOneLine = note !== null && !note.action && summary !== null;
  const summaryLine = summary && (
    <WorkSummary
      messageId={message.id}
      text={summary}
      className={isOneLine ? undefined : "mt-1 px-1 py-0.5"}
    />
  );
  const lastBubble = blocks.filter(({ type }) => type === "bubble").pop();

  // The first bubble takes the place of the working one, which was already there.
  const [firstKey] = useState(() =>
    message.isLive ? blocks[0]?.key : undefined,
  );

  return (
    <div className="relative">
      {blocks.map((block, i) => {
        const above = blocks[i - 1];
        const below = blocks[i + 1];
        const isBubble = block.type === "bubble";
        const joinsPrevious =
          isBubble && (above ? above.type === "bubble" : joinsAbove);
        const isCrowned = isBubble && hasReaction(message, block.bubbleKey);
        return (
          <div
            key={block.key}
            className={cn(
              i > 0 && (joinsPrevious ? "pt-0.5" : "pt-2"),
              isCrowned && "pt-4",
            )}
          >
            <div data-block>
              {isBubble ? (
                <TextBubble
                  message={message}
                  bubbleKey={block.bubbleKey}
                  text={block.text}
                  isWide={block.isWide}
                  isGrowing={isRunning && !below}
                  isNew={isNew && block.key !== firstKey}
                  opensFromDots={block.key === firstKey}
                  isLast={block === lastBubble}
                  joinsAbove={joinsPrevious}
                  joinsBelow={
                    below
                      ? below.type === "bubble"
                      : joinsBelow && !summary && !hasNote
                  }
                />
              ) : (
                <ReplyBlock message={message} block={block} />
              )}
            </div>
          </div>
        );
      })}

      {hasNote && (
        <div
          data-block
          className={cn(
            "flex flex-wrap items-center gap-x-1.5",
            blocks.length > 0 && "pt-1.5",
          )}
        >
          <RunNote replyId={message.id} note={note} />
          {isOneLine && (
            <>
              <span aria-hidden className="text-muted-foreground text-detail">
                ·
              </span>
              {summaryLine}
            </>
          )}
        </div>
      )}
      {!isOneLine && summaryLine}
      {hasReaction(message, "") && (
        <div className="relative mt-4 h-2 w-12">
          <ReactionBadge message={message} bubbleKey="" />
        </div>
      )}
      {!isRunning && <MoreButton message={message} />}
    </div>
  );
}
