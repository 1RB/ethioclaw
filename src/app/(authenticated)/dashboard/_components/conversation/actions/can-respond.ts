import type { ThreadItem } from "../contract";

/** Whether the server has this message in its final wording, so it can be quoted. */
export function canReplyTo({
  unsent,
  delivery,
  runStatus,
}: ThreadItem): boolean {
  return (
    !unsent &&
    (delivery === null || delivery === "sent") &&
    runStatus !== "running"
  );
}

export function canReactTo(message: ThreadItem): boolean {
  return message.role === "assistant" && canReplyTo(message);
}
