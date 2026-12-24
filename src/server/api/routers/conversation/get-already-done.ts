import { isPartlyDone } from "../trustclaw/agent/approvals/is-partly-done";
import type { TurnRecord } from "../trustclaw/agent/conversation/get-turn-records";

/** What a turn did in the world, in words, including what may have gone through. */
export function getAlreadyDone({ replies }: Pick<TurnRecord, "replies">): string[] {
  return replies.flatMap(({ record }) =>
    record
      ? [
          ...record.done,
          ...record.failed.filter(({ text }) => isPartlyDone(text)),
          ...record.uncertain,
        ].map(({ text }) => text)
      : [],
  );
}
