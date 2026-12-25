import type { MessageGuard, Prisma } from "~/generated/prisma/client";
import type { ReplyRecord } from "../../../conversation/thread-message";
import { storedContent, type StoredPart } from "../stored-content.schema";
import { delegateRecord } from "../tools/delegate.schema";
import { didAct } from "./did-act";
import { getReplyRecord } from "./get-reply-record";
import { maxGuard } from "./max-guard";
import type { Tx } from "./with-instance-lock";

/** A reply that belongs to no turn, such as a scheduled one, is named by its id. */
export type TurnTarget = { turnId: string } | { replyId: string };

export interface TurnRecord {
  didAct: boolean;
  savedMemory: boolean;
  /** The highest guard of its messages and notes. */
  guard: MessageGuard;
  isFromTelegram: boolean;
  /** Every reply of the turn, oldest first. */
  replies: Array<{ id: string; record: ReplyRecord | null }>;
  /** The newest turn of the conversation. Scheduled runs don't count. */
  isLatest: boolean;
}

/** The approvals that the calls in a reply were held for. */
function getApprovalIds(parts: StoredPart[]): string[] {
  return parts.flatMap((part) => {
    if (part.type !== "dynamic-tool") return [];
    if (typeof part.output.approvalId === "string") {
      return [part.output.approvalId];
    }
    const crew = delegateRecord.safeParse(part.output);
    return crew.success
      ? crew.data.calls.flatMap(({ approvalId }) => approvalId ?? [])
      : [];
  });
}

function isMemorySave(part: StoredPart): boolean {
  return (
    part.type === "dynamic-tool" &&
    part.toolName === "memory_save" &&
    part.effect !== "skipped" &&
    part.output.saved === true
  );
}

/** Effects are missing on replies from before they were recorded. */
function isKnown(parts: StoredPart[], turnId: string | null): boolean {
  return (
    turnId !== null ||
    parts.every((part) => part.type !== "dynamic-tool" || part.effect)
  );
}

/**
 * The newest thing said that got or waits for an answer. A stop word and the
 * messages it cancelled are neither.
 */
function findNewest(tx: Tx, instanceId: string) {
  return tx.message.findFirst({
    where: {
      instanceId,
      source: { not: "cron" },
      replacedAt: null,
      deletedAt: null,
      OR: [
        { role: "assistant", messageType: "regular" },
        {
          role: "user",
          messageType: { in: ["regular", "note"] },
          OR: [{ needsReply: true }, { answeredById: { not: null } }],
        },
      ],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, turnId: true },
  });
}

/**
 * What turns did, from stored results, in the order of `targets`. The number of
 * queries doesn't grow with the targets: a history page asks for up to 200.
 */
export async function getTurnRecords(
  tx: Tx,
  { instanceId, targets }: { instanceId: string; targets: TurnTarget[] },
): Promise<TurnRecord[]> {
  if (targets.length === 0) return [];
  const turnIds = targets.flatMap((t) => ("turnId" in t ? [t.turnId] : []));
  const replyIds = targets.flatMap((t) => ("replyId" in t ? [t.replyId] : []));

  const replies = await tx.message.findMany({
    where: {
      instanceId,
      role: "assistant",
      messageType: "regular",
      OR: [{ turnId: { in: turnIds } }, { id: { in: replyIds } }],
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, turnId: true, content: true },
  });
  // Images make the content of user messages large, so it isn't read.
  const asked = await tx.message.findMany({
    where: {
      instanceId,
      role: "user",
      messageType: { in: ["regular", "note"] },
      turnId: { in: turnIds },
    },
    select: { turnId: true, guard: true, source: true },
  });
  const crewRows = await tx.message.findMany({
    where: {
      instanceId,
      role: "assistant",
      messageType: "hidden",
      replyToId: { in: replies.map(({ id }) => id) },
    },
    orderBy: { createdAt: "asc" },
    select: { replyToId: true, content: true },
  });
  const newest = await findNewest(tx, instanceId);

  const read = replies.map((reply) => {
    const crewContents = crewRows
      .filter(({ replyToId }) => replyToId === reply.id)
      .map(({ content }) => content);
    return {
      ...reply,
      crewContents,
      parts: storedContent.parse(reply.content),
      crewParts: crewContents.flatMap((content) =>
        storedContent.parse(content),
      ),
    };
  });
  const approvalIds = new Map(
    read.map(({ id, parts, crewParts }) => [
      id,
      getApprovalIds([...parts, ...crewParts]),
    ]),
  );
  const approvals = new Map(
    (
      await tx.approval.findMany({
        where: {
          instanceId,
          OR: [
            { id: { in: [...approvalIds.values()].flat() } },
            { messageId: { in: replies.map(({ id }) => id) } },
          ],
        },
        select: {
          id: true,
          messageId: true,
          toolName: true,
          input: true,
          status: true,
          error: true,
          expiresAt: true,
          decidedAt: true,
        },
      })
    ).map((approval) => [approval.id, approval]),
  );

  return targets.map((target): TurnRecord => {
    const own =
      "turnId" in target
        ? read.filter(({ turnId }) => turnId === target.turnId)
        : read.filter(({ id }) => id === target.replyId);
    const messages =
      "turnId" in target
        ? asked.filter(({ turnId }) => turnId === target.turnId)
        : [];
    const contents: Prisma.JsonValue[] = own.flatMap((reply) => [
      reply.content,
      ...reply.crewContents,
    ]);
    const ids = new Set(own.map(({ id }) => id));
    const requested = new Set(
      own.flatMap(({ id }) => approvalIds.get(id) ?? []),
    );

    return {
      didAct: didAct({
        contents,
        approvals: [...approvals.values()].filter(
          ({ id, messageId }) =>
            requested.has(id) || (messageId !== null && ids.has(messageId)),
        ),
      }),
      savedMemory: own.some(({ parts }) => parts.some(isMemorySave)),
      guard: maxGuard(messages.map(({ guard }) => guard)),
      isFromTelegram: messages.some(({ source }) => source === "telegram"),
      replies: own.map(({ id, turnId, parts, crewParts }) => ({
        id,
        record: isKnown(parts, turnId)
          ? getReplyRecord({ parts, crewParts, approvals })
          : null,
      })),
      isLatest:
        newest !== null &&
        ("turnId" in target
          ? newest.turnId === target.turnId
          : newest.id === target.replyId),
    };
  });
}
