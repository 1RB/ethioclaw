import type { MessageGuard } from "~/generated/prisma/client";

const RANK: Record<MessageGuard, number> = { none: 0, ask: 1, strict: 2 };

/** A turn's guard is the highest of its messages. */
export function maxGuard(guards: MessageGuard[]): MessageGuard {
  return guards.reduce<MessageGuard>(
    (highest, guard) => (RANK[guard] > RANK[highest] ? guard : highest),
    "none",
  );
}
