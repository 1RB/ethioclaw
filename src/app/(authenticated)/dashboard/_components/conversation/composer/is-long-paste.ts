const MIN_CHARS = 800;
const MIN_LINES = 10;
/** After "I'll paste an email instead", which short ones are too. */
const MIN_EMAIL_CHARS = 200;

/** Whether a pasted text would crowd out what they want to say about it. */
export function isLongPaste(text: string, isEmail: boolean): boolean {
  const { length } = text.trim();
  return (
    length >= (isEmail ? MIN_EMAIL_CHARS : MIN_CHARS) ||
    text.trim().split("\n").length > MIN_LINES
  );
}
