import type { BubbleTarget } from "../contract";
import { useComposerUi } from "../store/use-composer-ui";

let field: HTMLTextAreaElement | null = null;
/** Where the message was that the next reply is about, if not in the thread. */
let replyOrigin: DOMRect | null = null;

export function setComposerField(node: HTMLTextAreaElement | null): void {
  field = node;
}

/**
 * Phones only bring up the keyboard for a focus inside the tap itself, so call
 * these straight from the event handler.
 */
export function focusComposer(): void {
  field?.focus({ preventScroll: true });
}

/** `origin` is the place of a copy that was lifted out of the thread. */
export function startReply(
  target: BubbleTarget,
  origin: DOMRect | null = null,
): void {
  replyOrigin = origin;
  useComposerUi.setState({ mode: { type: "reply", target, isPeeking: false } });
  focusComposer();
}

export function takeReplyOrigin(): DOMRect | null {
  const origin = replyOrigin;
  replyOrigin = null;
  return origin;
}

/** What was typed stays, as a message of its own. */
export function endReply(): void {
  useComposerUi.setState({ mode: { type: "new" } });
  focusComposer();
}

export function startEdit(messageId: string): void {
  useComposerUi.setState({ mode: { type: "edit", messageId } });
  focusComposer();
}
