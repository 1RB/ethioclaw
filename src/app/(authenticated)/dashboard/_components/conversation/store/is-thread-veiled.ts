import type { ComposerUi } from "../contract";

/** Whether the thread is out of focus behind one message that is held or answered. */
export function isThreadVeiled({ menu, mode }: ComposerUi): boolean {
  return menu?.input === "touch" || (mode.type === "reply" && !mode.isPeeking);
}
