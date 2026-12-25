const SUBJECT = /^[ \t]*subject:[ \t]*(\S.*)$/im;
const MAX_CHARS = 120;

/** What a pasted text is called: an email's subject, or else its first line. */
export function getPasteTitle(text: string): string {
  const line = SUBJECT.exec(text)?.[1] ?? text.trim().split("\n")[0] ?? "";
  return line.trim().slice(0, MAX_CHARS);
}
