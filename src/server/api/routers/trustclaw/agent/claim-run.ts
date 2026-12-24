import moment from "moment";
import { Prisma } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";
import { contentSchema, toPrismaJson } from "./context/build-context";
import { RunConflictError } from "./run-conflict-error";
import { getStaleCutoff } from "./run-status";
import type { MessageSource } from "./setup";
import type { StoredUserPart } from "./types";

const ALREADY_ANSWERED =
  "This is already being answered. Reload the page to see the reply.";

interface ClaimRunParams {
  instanceId: string;
  runId: string;
  /** Set by chat, so that sending the same message again counts as a retry. */
  userMessageId?: string;
  userParts: StoredUserPart[];
  source: MessageSource;
  userMessageType?: "hidden";
}

export interface ClaimedRun {
  userMessageId: string;
  userParts: StoredUserPart[];
  /** The assistant row the run writes to. */
  replyId: string;
}

/**
 * Records the user's message together with its empty reply. A message that is
 * already recorded is not added again: its reply is taken over instead.
 */
export async function claimRun(params: ClaimRunParams): Promise<ClaimedRun> {
  const { userMessageId } = params;
  const isRecorded =
    userMessageId !== undefined &&
    (await db.message.count({ where: { id: userMessageId } })) > 0;
  return isRecorded
    ? takeOverReply({ ...params, userMessageId })
    : createRows(params);
}

async function createRows({
  instanceId,
  runId,
  userMessageId = crypto.randomUUID(),
  userParts,
  source,
  userMessageType,
}: ClaimRunParams): Promise<ClaimedRun> {
  const now = moment();
  const replyId = crypto.randomUUID();
  try {
    await db.$transaction([
      db.message.create({
        data: {
          id: userMessageId,
          instanceId,
          role: "user",
          content: userParts,
          source,
          createdAt: now.toDate(),
          ...(userMessageType && { messageType: userMessageType }),
        },
      }),
      db.message.create({
        data: {
          id: replyId,
          instanceId,
          role: "assistant",
          content: toPrismaJson([]),
          source,
          runStatus: "running",
          runId,
          heartbeatAt: now.toDate(),
          replyToId: userMessageId,
          inputTokens: 0,
          outputTokens: 0,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          // Equal times would leave the order of the two to chance.
          createdAt: now.clone().add(1, "ms").toDate(),
        },
      }),
    ]);
  } catch (error) {
    // The same message arrived twice at once and the other one was first.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new RunConflictError(ALREADY_ANSWERED);
    }
    throw error;
  }
  return { userMessageId, userParts, replyId };
}

async function takeOverReply({
  instanceId,
  runId,
  userMessageId,
}: ClaimRunParams & { userMessageId: string }): Promise<ClaimedRun> {
  const [latest, reply] = await Promise.all([
    db.message.findFirst({
      where: { instanceId, role: "user", messageType: "regular" },
      orderBy: { createdAt: "desc" },
      select: { id: true, content: true },
    }),
    db.message.findFirst({
      where: { instanceId, replyToId: userMessageId },
      select: { id: true },
    }),
  ]);
  if (latest?.id !== userMessageId || !reply) {
    throw new RunConflictError(
      "This can't be retried, because something newer was sent since. Send it again if you still want it.",
    );
  }

  // The check and the write are one statement, so of two retries only one runs.
  // A reply that already holds work is never started over: that could repeat it.
  const { count } = await db.message.updateMany({
    where: {
      id: reply.id,
      instanceId,
      content: { equals: [] },
      OR: [
        { runStatus: { in: ["stopped", "failed"] } },
        { runStatus: "running", heartbeatAt: { lt: getStaleCutoff() } },
      ],
    },
    data: { runStatus: "running", runId, heartbeatAt: new Date() },
  });
  if (count === 0) throw new RunConflictError(ALREADY_ANSWERED);

  return {
    userMessageId,
    userParts: toUserParts(latest.content),
    replyId: reply.id,
  };
}

function toUserParts(content: Prisma.JsonValue): StoredUserPart[] {
  const { data = [] } = contentSchema.safeParse(content);
  return data.flatMap(({ type, text, image, audio }): StoredUserPart[] => {
    if (type === "text" && text) return [{ type, text }];
    if (type === "image" && image) return [{ type, image }];
    if (type === "audio" && audio) return [{ type, audio }];
    return [];
  });
}
