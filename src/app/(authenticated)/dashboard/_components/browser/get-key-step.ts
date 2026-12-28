import type { PageStep } from "./step-queue";

const NAMED = new Set([
  "Enter",
  "Tab",
  "Backspace",
  "Delete",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);
/** With Control or Command. Any other belongs to the user's own browser. */
const SHORTCUTS = new Set(["a", "c", "x", "z", "y"]);

interface PressedKey {
  key: string;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  isComposing: boolean;
}

/** What a key on the user's keyboard does on the page, or null if nothing. */
export function getKeyStep(pressed: PressedKey): PageStep | null {
  const { key, shiftKey, altKey, ctrlKey, metaKey, isComposing } = pressed;
  if (isComposing) return null;
  // On many keyboards, Alt and Control together write a letter of their own
  const hasCommand = (ctrlKey || metaKey) && !(ctrlKey && altKey);
  const isLetter = [...key].length === 1;
  if (isLetter && !hasCommand) return { type: "type", text: key };
  if (isLetter) {
    const letter = key.toLowerCase();
    if (!SHORTCUTS.has(letter)) return null;
    return {
      type: "key",
      key: `Control+${shiftKey ? "Shift+" : ""}${letter}`,
    };
  }
  if (!NAMED.has(key)) return null;
  const held = [
    hasCommand && "Control",
    altKey && "Alt",
    shiftKey && "Shift",
  ].filter((name) => name !== false);
  return { type: "key", key: [...held, key].join("+") };
}
