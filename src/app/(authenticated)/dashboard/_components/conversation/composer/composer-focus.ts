import type { BubbleTarget } from "../contract";
import { useComposerUi } from "../store/use-composer-ui";

let field: HTMLTextAreaElement | null = null;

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

/** `from` is where the menu holds the message, if it was picked there. */
export function startReply(target: BubbleTarget, from?: DOMRect): void {
  useComposerUi.setState({ mode: { type: "reply", target, from } });
  focusComposer();
}

export function startEdit(messageId: string): void {
  useComposerUi.setState({ mode: { type: "edit", messageId } });
  focusComposer();
}
