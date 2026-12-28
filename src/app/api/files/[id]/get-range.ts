export interface ByteRange {
  start: number;
  /** The last byte, which is part of it. */
  end: number;
}

/**
 * The one part of a file that a player asks for. Null for all of it, "invalid" if
 * it lies outside.
 */
export function getRange(
  header: string | null,
  size: number,
): ByteRange | "invalid" | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!match || (!match[1] && !match[2])) return null;
  const last = size - 1;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(last, Number(match[2])) : last;
  return start > end || start > last ? "invalid" : { start, end };
}
