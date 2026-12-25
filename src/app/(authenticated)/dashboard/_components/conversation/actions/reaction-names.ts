import type { ThreadReaction } from "~/server/api/routers/conversation/thread-message";

/** How a screen reader says them. */
export const REACTION_NAMES: Record<ThreadReaction["emoji"], string> = {
  "❤️": "Heart",
  "👍": "Thumbs up",
  "👎": "Thumbs down",
  "😂": "Laugh",
  "‼️": "Emphasis",
  "❓": "Question",
  "✅": "Done",
};
