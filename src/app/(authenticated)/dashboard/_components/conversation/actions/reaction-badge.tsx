"use client";

import { useRef } from "react";
import { cn } from "~/lib/utils";
import type { ThreadItem } from "../contract";
import { findBubble } from "./bubble-element";
import { getMyReaction } from "./get-my-reaction";
import { openMenu } from "./menu-origin";
import { REACTION_NAMES } from "./reaction-names";
import { useConversationActions } from "../store/use-conversation-actions";

interface ReactionBadgeProps {
  message: ThreadItem;
  /** The bubble this belongs to, "" for the whole message. */
  bubbleKey: string;
}

/**
 * The reactions of one bubble, unconfirmed ones included. The row reserves their
 * space. Those with the key "" count for the whole message and show once, at its
 * end, however many cards it has. It sits on the upper inner corner of the
 * MessageGestures around it and reaches 16px above it.
 */
export function ReactionBadge({ message, bubbleKey }: ReactionBadgeProps) {
  const { react } = useConversationActions();
  const isMine = message.role === "user";
  const mine = getMyReaction(message, bubbleKey);
  const theirs = message.reactions.find(
    (reaction) =>
      reaction.actor === "assistant" && reaction.bubbleKey === bubbleKey,
  );
  const emoji = mine?.emoji ?? theirs?.emoji;

  // Only one that lands while its bubble is on screen moves, never one that was
  // there when the row appeared.
  const firstRef = useRef(emoji);
  const isNew = emoji !== firstRef.current;
  if (!emoji) {
    firstRef.current = undefined;
    return null;
  }

  const pill = (
    <span
      key={emoji}
      className={cn(
        "bg-popover border-border flex h-6 min-w-8 items-center justify-center rounded-full border px-1.5 text-sm leading-none",
        // Once the menu it was picked in is out of the way. The bubble is
        // back in its place by then
        isNew && "animate-reaction-in [animation-delay:160ms]",
        mine?.retry && "opacity-50 grayscale",
      )}
    >
      {emoji}
    </span>
  );
  const place = cn("absolute z-10", isMine ? "-left-2" : "-right-2");

  if (!mine) {
    return (
      <span
        role="img"
        aria-label={`Assistant reacted: ${REACTION_NAMES[emoji]}`}
        className={cn(place, "-top-4")}
      >
        {pill}
      </span>
    );
  }

  const target = { messageId: message.id, bubbleKey };
  const { retry } = mine;
  return (
    <button
      type="button"
      aria-label={
        retry
          ? `${REACTION_NAMES[emoji]}, not saved. Try again`
          : `You reacted: ${REACTION_NAMES[emoji]}. Change`
      }
      onClick={({ currentTarget }) => {
        if (retry) {
          react(target, retry.emoji);
          return;
        }
        const isTouch = window.matchMedia("(pointer: coarse)").matches;
        const approvalId = findBubble(target)?.dataset.approvalId;
        openMenu(
          { ...target, approvalId },
          isTouch ? "touch" : "pointer",
          isTouch ? null : currentTarget,
        );
      }}
      className={cn(
        place,
        "press focus-visible:ring-ring -top-6.5 -mx-1.5 flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2",
      )}
    >
      {pill}
    </button>
  );
}
