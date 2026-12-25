import type { Prisma } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";
import { getStaleCutoff } from "../run-status";

/** Compaction keeps it well below this. */
const MAX_ROWS = 200;

const contextRowSelect = {
  id: true,
  role: true,
  content: true,
  source: true,
  messageType: true,
  runStatus: true,
  heartbeatAt: true,
  turnId: true,
  needsReply: true,
  answeredById: true,
  quotedMessageId: true,
  quotedApprovalId: true,
  quotedText: true,
  contextNote: true,
  editedAt: true,
  deletedAt: true,
  createdAt: true,
} satisfies Prisma.MessageSelect;

export type ContextRow = Prisma.MessageGetPayload<{
  select: typeof contextRowSelect;
}>;

/**
 * The run that reads. A conversation run answers the messages it took and sees
 * nothing sent after them. A scheduled run works beside the conversation.
 */
export type ContextReader =
  | { type: "turn"; replyId: string; createdAt: Date; messageIds: string[] }
  | { type: "scheduled"; replyId: string }
  /** What is settled, for a summary. */
  | { type: "compaction" };

interface LoadContextParams {
  instanceId: string;
  lastCompactionAt: Date | null;
  reader: ContextReader;
  limit?: number;
}

async function getVisible(
  instanceId: string,
  reader: ContextReader,
): Promise<Prisma.MessageWhereInput> {
  const settled: Prisma.MessageWhereInput = { needsReply: false };
  if (reader.type === "turn") {
    return {
      OR: [
        { id: { in: reader.messageIds } },
        { ...settled, createdAt: { lt: reader.createdAt } },
      ],
    };
  }

  // What another run is working on isn't an open request to this one. It could
  // otherwise be done twice.
  const running = await db.message.findMany({
    where: {
      instanceId,
      role: "assistant",
      messageType: "regular",
      runStatus: "running",
      heartbeatAt: { gte: getStaleCutoff() },
    },
    select: { id: true, turnId: true },
  });
  const turnIds = running.flatMap(({ turnId }) => turnId ?? []);
  return {
    ...settled,
    AND: [
      { id: { notIn: running.map(({ id }) => id) } },
      { OR: [{ turnId: null }, { turnId: { notIn: turnIds } }] },
    ],
  };
}

/** The newest rows of the thread that a run may see, oldest first. */
export async function loadContextRows({
  instanceId,
  lastCompactionAt,
  reader,
  limit = MAX_ROWS,
}: LoadContextParams): Promise<ContextRow[]> {
  const visible = await getVisible(instanceId, reader);
  const own = reader.type === "turn" ? reader.messageIds : [];
  const rows = await db.message.findMany({
    where: {
      instanceId,
      messageType: { in: ["regular", "note", "action_result"] },
      replacedAt: null,
      ...("replyId" in reader && { id: { not: reader.replyId } }),
      AND: [
        visible,
        // Unsent before a reply took it, so it never was part of the thread.
        { OR: [{ deletedAt: null }, { answeredById: { not: null } }] },
        lastCompactionAt
          ? {
              OR: [
                { createdAt: { gte: lastCompactionAt } },
                { id: { in: own } },
              ],
            }
          : {},
      ],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
    select: contextRowSelect,
  });
  return rows.reverse();
}
