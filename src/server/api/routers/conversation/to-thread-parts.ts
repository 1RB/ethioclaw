import { classifyToolCall } from "../trustclaw/agent/approvals/classify-tool-call";
import type {
  StoredPart,
  StoredToolPart,
} from "../trustclaw/agent/stored-content.schema";
import { getImageUrl } from "./get-image-url";
import type { ThreadPart, ThreadToolPart } from "./thread-message";

/** The thread itself shows what these returned: connect buttons and crew work. */
const SHOWN_OUTPUTS = new Set(["COMPOSIO_MANAGE_CONNECTIONS", "delegate"]);
const OWN_READS = new Set(["memory_search", "panel_list"]);

function isRead({ toolName, input, output, effect }: StoredToolPart): boolean {
  if (effect) return effect === "read";
  // Rows from before effects were stored. This only decides what is sent along.
  if (output.status === "approval_required") return false;
  if (OWN_READS.has(toolName)) return true;
  return (
    /^[A-Z]/.test(toolName) && !classifyToolCall(toolName, input).needsApproval
  );
}

export function toThreadToolPart(
  part: StoredToolPart,
  { trimReads }: { trimReads: boolean },
): ThreadToolPart {
  const { toolCallId, toolName, state, input, output, effect } = part;
  const isTrimmed =
    trimReads &&
    state === "output-available" &&
    !SHOWN_OUTPUTS.has(toolName) &&
    isRead(part);
  return {
    type: "dynamic-tool",
    toolCallId,
    toolName,
    state,
    input,
    output: isTrimmed ? null : output,
    ...(effect && { effect }),
    isTrimmed,
  };
}

/** Stored parts as clients see them: links for images, no outputs of reads. */
export function toThreadParts(
  messageId: string,
  parts: StoredPart[],
): ThreadPart[] {
  let imageCount = 0;
  return parts.map((part) => {
    switch (part.type) {
      case "text":
        return part;
      case "image":
        return {
          type: "image",
          url: getImageUrl(messageId, imageCount++),
          width: part.width ?? null,
          height: part.height ?? null,
        };
      case "connect_card":
        return part;
      case "audio":
        return { type: "audio" };
      case "dynamic-tool":
        return toThreadToolPart(part, { trimReads: true });
    }
  });
}
