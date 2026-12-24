import type { MessageGuard } from "~/generated/prisma/client";
import { getNextCreatedAt } from "./add-message";
import { findWaiting, type WaitingMessage } from "./find-waiting";
import { maxGuard } from "./max-guard";
import { queueDueReactions } from "./queue-due-reactions";
import type { Tx } from "./with-instance-lock";

export interface SeenReaction {
  messageId: string;
  bubbleKey: string;
  emoji: string;
}

export interface TakenTurn {
  turnId: string;
  replyId: string;
  /** When the reply was added. What came later isn't part of it. */
  createdAt: Date;
  /** What it answers, oldest first. */
  messages: WaitingMessage[];
  guard: MessageGuard;
  isFromTelegram: boolean;
  /** Silent reactions that the model hasn't heard of yet. */
  reactions: SeenReaction[];
}

/**
 * Messages that wait can belong to several turns, such as one that came in while
 * an earlier one was answered. They are answered together, so they become part
 * of the oldest of them, and what restricts any of them restricts them all.
 */
async function joinTurns(
  tx: Tx,
  instanceId: string,
  waiting: WaitingMessage[],
) {
  const turnIds = [...new Set(waiting.map(({ id, turnId }) => turnId ?? id))];
  const members = await tx.message.findMany({
    where: { instanceId, role: "user", turnId: { in: turnIds } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { turnId: true, guard: true, source: true },
  });
  const turnId = members[0]?.turnId ?? turnIds[0]!;
  const guard = maxGuard([...members, ...waiting].map((row) => row.guard));

  const moved = waiting.filter((message) => message.turnId !== turnId);
  if (moved.length > 0) {
    await tx.message.updateMany({
      where: { instanceId, id: { in: moved.map(({ id }) => id) } },
      data: { turnId, guard },
    });
  }
  return {
    turnId,
    guard,
    isFromTelegram: [...members, ...waiting].some(
      ({ source }) => source === "telegram",
    ),
  };
}

function isRegular({ messageType }: WaitingMessage): boolean {
  return messageType === "regular";
}

/** Marks silent reactions as told to the model and returns them. */
async function seeReactions(tx: Tx, instanceId: string) {
  return tx.messageReaction.updateManyAndReturn({
    where: { instanceId, actor: "user", seenAt: null, effectAfter: null },
    data: { seenAt: new Date() },
    select: { messageId: true, bubbleKey: true, emoji: true },
  });
}

/**
 * Takes everything that waits for an answer and adds the reply that will answer
 * it. Null if nothing waits. Call it under the lock, as the live run.
 */
export async function takeTurn(
  tx: Tx,
  { instanceId, runId }: { instanceId: string; runId: string },
): Promise<TakenTurn | null> {
  await queueDueReactions(tx, { instanceId });
  const messages = await findWaiting(tx, instanceId);
  const newest = messages.at(-1);
  if (!newest) return null;

  const turn = await joinTurns(tx, instanceId, messages);
  const reactions = await seeReactions(tx, instanceId);
  const createdAt = await getNextCreatedAt(tx, instanceId);
  const { id: replyId } = await tx.message.create({
    data: {
      id: crypto.randomUUID(),
      instanceId,
      role: "assistant",
      content: [],
      source: turn.isFromTelegram ? "telegram" : "web",
      turnId: turn.turnId,
      runStatus: "running",
      runId,
      heartbeatAt: new Date(),
      replyToId: [...messages].reverse().find(isRegular)?.id ?? newest.id,
      inputTokens: 0,
      outputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      createdAt,
    },
    select: { id: true },
  });
  await tx.message.updateMany({
    where: { instanceId, id: { in: messages.map(({ id }) => id) } },
    data: { needsReply: false, answeredById: replyId, runStatus: "complete" },
  });
  return { ...turn, replyId, createdAt, messages, reactions };
}
