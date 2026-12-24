import type { UIMessage } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import { stripToolResultEchoes } from "~/server/api/routers/trustclaw/agent/strip-tool-echoes";
import type { ToolPart } from "../../../tool-results/tool-log-entry";

export type MessageSegment =
  | { kind: "text"; text: string }
  | { kind: "tools"; parts: ToolPart[] };

/** Joins neighbouring text and neighbouring tool calls into one segment each. */
export function segmentParts(parts: UIMessage["parts"]): MessageSegment[] {
  const segments: MessageSegment[] = [];

  for (const part of parts) {
    const last = segments[segments.length - 1];
    if (part.type === "text") {
      if (!part.text) continue;
      if (last?.kind === "text") last.text += part.text;
      else segments.push({ kind: "text", text: part.text });
    } else if (isToolUIPart(part)) {
      if (last?.kind === "tools") last.parts.push(part);
      else segments.push({ kind: "tools", parts: [part] });
    }
  }

  return segments.flatMap((segment): MessageSegment[] => {
    if (segment.kind === "tools") return [segment];
    const text = stripToolResultEchoes(segment.text);
    return text ? [{ kind: "text", text }] : [];
  });
}
