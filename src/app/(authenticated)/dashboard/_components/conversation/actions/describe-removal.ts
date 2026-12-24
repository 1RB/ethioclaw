import type { UnsendOutput } from "~/server/api/routers/conversation/unsend.schema";

/** The toast after a message was taken back, with what that couldn't undo. */
export function describeRemoval(
  removal: "unsend" | "delete",
  { alreadyDone, withdrew, savedMemory, inSummary }: UnsendOutput,
): string {
  return [
    removal === "unsend" ? "Message unsent." : "Message deleted.",
    withdrew === 1 && "The request waiting for you was withdrawn.",
    withdrew > 1 && `${withdrew} requests waiting for you were withdrawn.`,
    alreadyDone.length > 0 && `Already done: ${alreadyDone.join("; ")}.`,
    savedMemory && "Anything saved to memory stays there.",
    inSummary && "A summary may still mention it.",
  ]
    .filter((sentence) => sentence !== false)
    .join(" ");
}
