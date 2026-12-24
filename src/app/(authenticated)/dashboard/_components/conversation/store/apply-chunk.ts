import type { UIMessageChunk } from "ai";
import { z } from "zod";
import type {
  ThreadPart,
  ThreadToolPart,
} from "~/server/api/routers/conversation/thread-message";

/** A reply as it is being streamed. */
export interface LiveReply {
  id: string;
  createdAt: Date;
  parts: ThreadPart[];
  /** Where the text of each open text part is, by its id in the stream. */
  textAt: Record<string, number>;
}

const record = z.record(z.unknown()).catch({});

function setTool(
  reply: LiveReply,
  toolCallId: string,
  change: Partial<ThreadToolPart>,
): LiveReply {
  const index = reply.parts.findIndex(
    (part) => part.type === "dynamic-tool" && part.toolCallId === toolCallId,
  );
  const current = reply.parts[index];
  const part: ThreadToolPart = {
    type: "dynamic-tool",
    toolCallId,
    toolName: "",
    state: "input-streaming",
    input: {},
    output: null,
    isTrimmed: false,
    ...(current?.type === "dynamic-tool" && current),
    ...change,
  };
  const parts = [...reply.parts];
  if (index === -1) parts.push(part);
  else parts[index] = part;
  return { ...reply, parts };
}

/** Adds one piece of the stream. What doesn't show returns the same reply. */
export function applyChunk(reply: LiveReply, chunk: UIMessageChunk): LiveReply {
  switch (chunk.type) {
    case "text-start":
      return {
        ...reply,
        parts: [...reply.parts, { type: "text", text: "" }],
        textAt: { ...reply.textAt, [chunk.id]: reply.parts.length },
      };
    case "text-delta": {
      const index = reply.textAt[chunk.id];
      const part = index === undefined ? undefined : reply.parts[index];
      if (index === undefined || part?.type !== "text") return reply;
      const parts = [...reply.parts];
      parts[index] = { ...part, text: part.text + chunk.delta };
      return { ...reply, parts };
    }
    case "tool-input-start":
      return setTool(reply, chunk.toolCallId, { toolName: chunk.toolName });
    case "tool-input-available":
      return setTool(reply, chunk.toolCallId, {
        toolName: chunk.toolName,
        input: record.parse(chunk.input),
        state: "input-available",
      });
    case "tool-output-available":
      return setTool(reply, chunk.toolCallId, {
        output: record.parse(chunk.output),
        state: "output-available",
      });
    case "tool-input-error":
    case "tool-output-error":
      return setTool(reply, chunk.toolCallId, {
        output: { error: chunk.errorText },
        state: "output-error",
      });
    default:
      return reply;
  }
}
