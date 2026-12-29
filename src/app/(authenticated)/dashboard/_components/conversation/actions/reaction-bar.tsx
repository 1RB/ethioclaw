"use client";

import { ToggleGroup } from "radix-ui";
import {
  reactionEmoji,
  USER_REACTIONS,
} from "~/server/api/routers/conversation/thread-message";
import type { BubbleTarget, ThreadItem } from "../contract";
import { getMyReaction } from "./get-my-reaction";
import { REACTION_NAMES } from "./reaction-names";
import { useReact } from "./use-react";

interface ReactionBarProps {
  message: ThreadItem;
  target: BubbleTarget;
  /** Called first, while the tap is still being handled. */
  onPick: () => void;
}

export function ReactionBar({ message, target, onPick }: ReactionBarProps) {
  const react = useReact();
  const mine = getMyReaction(message, target.bubbleKey);

  return (
    <ToggleGroup.Root
      type="single"
      orientation="horizontal"
      aria-label="React"
      value={mine?.emoji ?? ""}
      // Empty when the current one is picked again, which useReact works out.
      onValueChange={(value) => {
        const picked = reactionEmoji.safeParse(value || mine?.emoji);
        if (!picked.success) return;
        onPick();
        react(message, target, picked.data);
      }}
      className="flex p-1"
    >
      {USER_REACTIONS.map((emoji) => (
        <ToggleGroup.Item
          key={emoji}
          value={emoji}
          aria-label={REACTION_NAMES[emoji]}
          className="press data-[state=on]:bg-accent hover:bg-accent focus-visible:ring-ring flex size-11 items-center justify-center rounded-full text-2xl leading-none outline-none [--press-scale:0.88] focus-visible:ring-2 pointer-fine:size-9 pointer-fine:text-xl"
        >
          {emoji}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
