import type { ReactionEmoji } from "~/server/api/routers/conversation/thread-message";

/** How a screen reader says them. */
export const REACTION_NAMES: Record<ReactionEmoji, string> = {
  "❤️": "Heart",
  "👍": "Thumbs up",
  "👎": "Thumbs down",
  "😂": "Laugh",
  "‼️": "Emphasis",
  "❓": "Question",
};
