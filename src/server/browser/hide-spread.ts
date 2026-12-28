/** A code is often drawn with an element for each digit or group. */
const MAX_PIECE = 4;
const PIECE = /^(\s*- .*?(?:"|: "?))([\p{L}\d]{1,4})("?(?: \[[^\]]*\])*:?)$/u;

/**
 * Hides secrets whose characters are spread over consecutive lines of an outline,
 * which no search in the text itself would find.
 */
export function hideSpread(
  secrets: string[],
  outline: string,
  mask: string,
): string {
  const lines = outline.split("\n");
  const pieces = lines.flatMap((line, index) => {
    const text = PIECE.exec(line)?.[2];
    return text ? [{ index, text }] : [];
  });
  if (pieces.length < 2) return outline;
  const joined = pieces.map(({ text }) => text.toLowerCase()).join("");
  const isHidden = new Set<number>();
  for (const secret of secrets) {
    const chars = secret.replace(/[\s./-]/g, "").toLowerCase();
    if (chars.length <= MAX_PIECE - 1) continue;
    let from = joined.indexOf(chars);
    while (from >= 0) {
      let start = 0;
      for (const { index, text } of pieces) {
        const end = start + text.length;
        if (end > from && start < from + chars.length) isHidden.add(index);
        start = end;
      }
      from = joined.indexOf(chars, from + 1);
    }
  }
  return lines
    .map((line, index) =>
      isHidden.has(index) ? line.replace(PIECE, `$1${mask}$3`) : line,
    )
    .join("\n");
}
