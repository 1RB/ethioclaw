import type { StoredPart } from "./stored-content.schema";

const MAX_CHARS = 160;

/**
 * Models like to say that something is waiting, which stops being true once the
 * card is decided. Such a sentence, a short last text directly after calls that
 * were all held, is marked so that it is shown only until then.
 */
export function markWhilePending(parts: StoredPart[]): StoredPart[] {
  const last = parts.at(-1);
  if (last?.type !== "text" || last.text.length > MAX_CHARS) return parts;

  const approvalIds: string[] = [];
  for (const part of parts.slice(0, -1).reverse()) {
    if (part.type !== "dynamic-tool") break;
    const { approvalId } = part.output;
    if (part.effect !== "held" || typeof approvalId !== "string") return parts;
    approvalIds.push(approvalId);
  }
  if (approvalIds.length === 0) return parts;
  return [
    ...parts.slice(0, -1),
    { ...last, whilePending: approvalIds.reverse() },
  ];
}
