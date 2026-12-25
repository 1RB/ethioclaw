import type { UIMessageChunk } from "ai";
import { z } from "zod";
import { threadMessage } from "./thread-message";

const chunk = z.custom<UIMessageChunk>(
  (value) => typeof value === "object" && value !== null && "type" in value,
);

/** What POST and GET /api/chat stream. One stream can carry several replies. */
export const wireEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("saved"), message: threadMessage }),
  z.object({
    type: z.literal("turn"),
    replyId: z.string(),
    answers: z.array(z.string()),
    createdAt: z.coerce.date(),
  }),
  z.object({ type: z.literal("chunk"), replyId: z.string(), chunk }),
  /** The reply was dropped before it showed anything. Another one follows. */
  z.object({ type: z.literal("dropped"), replyId: z.string() }),
  z.object({ type: z.literal("settled"), message: threadMessage }),
  z.object({ type: z.literal("idle") }),
]);
export type WireEvent = z.infer<typeof wireEvent>;

export function encodeWireEvent(event: WireEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

/** Reads one line of the stream. Null for blank lines and comments. */
export function decodeWireLine(line: string): WireEvent | null {
  if (!line.startsWith("data:")) return null;
  return wireEvent.parse(JSON.parse(line.slice("data:".length)));
}
