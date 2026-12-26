import type { BubbleTarget } from "../contract";
import { useComposerUi } from "../store/use-composer-ui";

let field: HTMLTextAreaElement | null = null;
let prefillText: ((text: string) => void) | null = null;
/** Where the message was that the next reply is about, if not in the thread. */
let replyOrigin: DOMRect | null = null;

export function setComposerField(node: HTMLTextAreaElement | null): void {
  field = node;
}

export function setComposerPrefill(
  prefill: ((text: string) => void) | null,
): void {
  prefillText = prefill;
}

/**
 * Phones only bring up the keyboard for a focus inside the tap itself, so call
 * these straight from the event handler.
 */
export function focusComposer(): void {
  field?.focus({ preventScroll: true });
}

/** Words for someone to finish, after what is in the field already. Nothing is sent. */
export function prefillComposer(text: string): void {
  useComposerUi.setState({ mode: { type: "new" } });
  prefillText?.(text);
  focusComposer();
  requestAnimationFrame(() => {
    if (!field) return;
    field.setSelectionRange(field.value.length, field.value.length);
    field.scrollTop = field.scrollHeight;
  });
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
