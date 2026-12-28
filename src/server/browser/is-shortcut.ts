const MODIFIERS = /^((Control|Shift|Alt|Meta)\+)*/;
/** They move around, or press and close what the page shows. */
const PLAIN =
  /^(Shift\+)*(Enter|NumpadEnter|Space|Escape|Tab|Arrow(Up|Down|Left|Right)|PageUp|PageDown|Home|End)$/;

/**
 * Whether a key can do something that nothing on the page tells of, such as "#" to
 * delete an email or Control+Enter to send one. A text field takes most keys as
 * text.
 */
export function isShortcut(key: string, isInText: boolean): boolean {
  if (!isInText) return !PLAIN.test(key);
  const [held] = MODIFIERS.exec(key) ?? [""];
  const isSend = /^(Numpad)?Enter$/.test(key.slice(held.length));
  return isSend && /Control|Alt|Meta/.test(held);
}
