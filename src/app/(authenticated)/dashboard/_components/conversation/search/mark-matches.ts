export interface TextPiece {
  text: string;
  start: number;
  isMatch: boolean;
}

/** Cuts text into the pieces that match the search and those in between. */
export function markMatches(text: string, query: string): TextPiece[] {
  const needle = query.trim();
  if (!needle) return [{ text, start: 0, isMatch: false }];
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let start = 0;
  return text.split(new RegExp(`(${escaped})`, "gi")).flatMap((piece, i) => {
    if (!piece) return [];
    const entry = { text: piece, start, isMatch: i % 2 === 1 };
    start += piece.length;
    return [entry];
  });
}
