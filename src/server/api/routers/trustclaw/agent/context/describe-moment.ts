import moment from "moment-timezone";
import type { ReconstructedMessage } from "../types";
import { appNote } from "./app-note";
import { sanitizeString } from "./build-context";

/**
 * Adds what is only true right now to the newest message. In the system prompt it
 * would change what every request begins with, and nothing could be cached.
 */
export function describeMoment(
  messages: ReconstructedMessage[],
  { memories, timezone }: { memories: string[]; timezone: string },
): ReconstructedMessage[] {
  const last = messages.at(-1);
  if (last?.role !== "user") return messages;
  const now = moment().tz(timezone).format("dddd, MMMM D, YYYY h:mm A");
  const lines = [
    `Current time: ${now} (${timezone})`,
    ...(memories.length > 0
      ? [
          "Memories that may be relevant to this message:",
          ...memories.map((memory) => `- ${memory}`),
        ]
      : []),
  ];
  const content =
    typeof last.content === "string"
      ? [{ type: "text" as const, text: last.content }]
      : last.content;
  return [
    ...messages.slice(0, -1),
    {
      ...last,
      content: [
        { type: "text", text: appNote(sanitizeString(lines.join("\n"))) },
        ...content,
      ],
    },
  ];
}
