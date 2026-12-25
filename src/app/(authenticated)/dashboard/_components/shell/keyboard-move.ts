/** Sent on the shell when the keyboard came or went, and all is in place already. */
export const KEYBOARD_MOVE = "keyboardmove";

/** How far the lower edge of the shell went up. Negative when it goes down. */
export type KeyboardMove = CustomEvent<number>;
