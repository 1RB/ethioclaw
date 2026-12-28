import { formatSize } from "~/server/files/format-size";

interface Rejected {
  empty: File[];
  large: File[];
  maxBytes: number;
  /** How many didn't fit into the message. */
  extraCount: number;
  maxCount: number;
}

const name = (files: File[]) =>
  files.length === 1 ? (files[0]?.name ?? "") : `${files.length} files`;

/** Says once for each reason why files weren't added. Null if all of them were. */
export function describeRejected({
  empty,
  large,
  maxBytes,
  extraCount,
  maxCount,
}: Rejected): string | null {
  const reasons = [
    large.length > 0 &&
      `${name(large)} ${large.length === 1 ? "is" : "are"} too large. A file can have up to ${formatSize(maxBytes)}.`,
    empty.length > 0 &&
      `${name(empty)} ${empty.length === 1 ? "is" : "are"} empty.`,
    extraCount > 0 &&
      `A message can have up to ${maxCount} files, so ${extraCount} ${extraCount === 1 ? "was" : "were"} left out.`,
  ].filter((reason) => reason !== false);
  return reasons.length > 0 ? reasons.join(" ") : null;
}
