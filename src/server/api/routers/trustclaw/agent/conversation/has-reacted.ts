import type { StoredPart } from "../stored-content.schema";

/** Whether the reply put a reaction on a message, or took one back. */
export function hasReacted(parts: StoredPart[]): boolean {
  return parts.some(
    (part) =>
      part.type === "dynamic-tool" &&
      part.toolName === "react" &&
      part.output.reacted === true,
  );
}
