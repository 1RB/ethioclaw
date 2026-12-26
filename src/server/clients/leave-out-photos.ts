import { z } from "zod";

const block = z.object({ type: z.string() }).passthrough();
const message = z
  .object({ content: z.union([z.string(), z.array(block)]) })
  .passthrough();
const request = z.object({ messages: z.array(message) }).passthrough();

/** Takes the oldest photos out of a request to Claude until it fits. */
export function leaveOutPhotos(body: string, maxBytes: number): string {
  let excess = Buffer.byteLength(body) - maxBytes;
  if (excess <= 0) return body;
  const parsed = request.parse(JSON.parse(body));
  const messages = parsed.messages.map((message) => ({
    ...message,
    content:
      typeof message.content === "string"
        ? message.content
        : message.content.map((part) => {
            if (part.type !== "image" || excess <= 0) return part;
            const note = {
              type: "text",
              text: "[An earlier photo that no longer fits in here]",
            };
            excess -= JSON.stringify(part).length - JSON.stringify(note).length;
            return note;
          }),
  }));
  return JSON.stringify({ ...parsed, messages });
}
