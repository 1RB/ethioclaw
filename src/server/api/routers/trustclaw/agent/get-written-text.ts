import type { StoredPart } from "./stored-content.schema";

/** All of what a message says in writing. */
export function getWrittenText(parts: StoredPart[]): string {
  return parts
    .flatMap((part) => (part.type === "text" ? [part.text.trim()] : []))
    .filter(Boolean)
    .join("\n");
}
