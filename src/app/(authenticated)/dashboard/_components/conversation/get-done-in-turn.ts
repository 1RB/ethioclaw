import type { ThreadItem } from "./contract";

export interface DoneInTurn {
  done: string[];
  /** Cut off, so they may or may not have gone through. */
  uncertain: string[];
}

/**
 * What was already done because of one of the user's messages, over every reply
 * of its turn. The edit bar shows it before an edit is sent. Empty for messages
 * from before turns were recorded.
 */
export function getDoneInTurn(
  messages: ThreadItem[],
  messageId: string,
): DoneInTurn {
  const turnId = messages.find(({ id }) => id === messageId)?.turnId;
  const records = turnId
    ? messages.flatMap((message) =>
        message.turnId === turnId && message.record ? [message.record] : [],
      )
    : [];
  return {
    done: records.flatMap(({ done }) => done.map(({ text }) => text)),
    uncertain: records.flatMap(({ uncertain }) =>
      uncertain.map(({ text }) => text),
    ),
  };
}
