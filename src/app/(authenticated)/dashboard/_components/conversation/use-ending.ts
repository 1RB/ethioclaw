import { useEffect, useState } from "react";
import type { ThreadItem } from "./contract";
import { conversationStore } from "./store/conversation-store";

const SHOWN_MS = { done: 2400, problem: 6000 } as const;
/** A yes can come for something a few replies back. */
const RECENT = 20;

type Ending = keyof typeof SHOWN_MS;

/** How much a reply got done, by its record. None as long as anything went wrong. */
function countDone({ runStatus, record }: ThreadItem): number {
  const isClean =
    runStatus === "complete" &&
    record?.failed.length === 0 &&
    record.uncertain.length === 0 &&
    record.skipped === 0;
  return isClean ? record.done.length : 0;
}

function getRecentReplies(messages: ThreadItem[]): ThreadItem[] {
  return messages.slice(-RECENT).filter(({ role }) => role === "assistant");
}

/**
 * For a moment, how something ended while the user was here: a reply that
 * failed, or one that really did something, right away or after a yes.
 */
export function useEnding(): Ending | null {
  const [ending, setEnding] = useState<{ kind: Ending } | null>(null);

  useEffect(() => {
    let seen = getRecentReplies(conversationStore.getState().messages);
    return conversationStore.subscribe(({ messages }, { messages: last }) => {
      if (messages === last) return;
      const before = new Map(seen.map((reply) => [reply.id, reply]));
      seen = getRecentReplies(messages);
      for (const reply of seen) {
        const known = before.get(reply.id);
        if (!known || known === reply) continue;
        if (reply.runStatus === "failed" && known.runStatus === "running") {
          setEnding({ kind: "problem" });
        } else if (countDone(reply) > countDone(known)) {
          setEnding({ kind: "done" });
        }
      }
    });
  }, []);

  useEffect(() => {
    if (!ending) return;
    const timer = window.setTimeout(
      () => setEnding(null),
      SHOWN_MS[ending.kind],
    );
    return () => window.clearTimeout(timer);
  }, [ending]);

  return ending?.kind ?? null;
}
