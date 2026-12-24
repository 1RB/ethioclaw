import moment from "moment";
import { decodeCursor, encodeCursor } from "./cursor";

/** A write is given its time before it is committed, so the last seconds count again. */
export const SINCE_OVERLAP_MS = 10_000;

export interface Since {
  from: Date;
  /** Set when the last answer was cut short: go on after exactly this row. */
  afterId: string | null;
}

export function encodeSince(date: Date): string {
  return encodeCursor({
    createdAt: moment(date).subtract(SINCE_OVERLAP_MS, "ms").toDate(),
    id: "-",
  });
}

export function encodeSinceRow(row: { updatedAt: Date; id: string }): string {
  return encodeCursor({ createdAt: row.updatedAt, id: `+${row.id}` });
}

export function decodeSince(since: string): Since {
  const { createdAt, id } = decodeCursor(since);
  return {
    from: createdAt,
    afterId: id.startsWith("+") ? id.slice(1) : null,
  };
}
