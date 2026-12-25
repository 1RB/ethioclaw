import { textFieldAdapter } from "@ui-sdk/core/trigger-menu";

/**
 * Changes part of the field the way typing does, so that undo knows about it:
 * Ctrl+Z, a shake or a swipe with three fingers. False if the field hasn't got
 * the focus, since this would bring the keyboard up.
 */
export function replaceText(
  field: HTMLTextAreaElement | null,
  range: { start: number; end: number },
  text: string,
): boolean {
  if (!field || document.activeElement !== field) return false;
  textFieldAdapter(field).replace(range, text);
  return true;
}
