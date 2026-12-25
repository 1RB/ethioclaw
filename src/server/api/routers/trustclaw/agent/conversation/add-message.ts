import { TRPCError } from "@trpc/server";
import moment from "moment";
import type {
  MessageGuard,
  MessageRole,
  MessageSource,
  MessageType,
  Prisma,
} from "~/generated/prisma/client";
import type { Tx } from "./with-instance-lock";

export interface NewMessage {
  /** Fixed for anything that can arrive twice, such as `tg-<chat>-<message>`. */
  id: string;
  instanceId: string;
  role: MessageRole;
  messageType: MessageType;
  source: MessageSource;
  content: Prisma.InputJsonValue;
  /** Missing starts a new turn with the message's own id. */
  turnId?: string;
  guard?: MessageGuard;
  needsReply: boolean;
  /** Replies: the message it answers. */
  replyToId?: string;
  contextNote?: string;
  quotedMessageId?: string;
  quotedBubbleKey?: string;
  quotedApprovalId?: string;
  quotedText?: string;
}

export interface AddedMessage {
  id: string;
  turnId: string;
  createdAt: Date;
  /** False if this id was stored already. Nothing was changed then. */
  isNew: boolean;
}

/** The time a row needs to come after every other one of its instance. */
export async function getNextCreatedAt(
  tx: Tx,
  instanceId: string,
): Promise<Date> {
  const newest = await tx.message.findFirst({
    where: { instanceId },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return newest
    ? moment.max(moment(), moment(newest.createdAt).add(1, "ms")).toDate()
    : moment().toDate();
}

/**
 * Adds a row under the instance lock. `createdAt` is the later of now and 1ms
 * after the newest row, so the order of messages is total. Throws CONFLICT if
 * the id belongs to another instance.
 */
export async function addMessage(
  tx: Tx,
  { turnId, ...message }: NewMessage,
): Promise<AddedMessage> {
  const createdAt = await getNextCreatedAt(tx, message.instanceId);
  // Unlike `create`, this leaves the transaction usable when the id is taken.
  const { count } = await tx.message.createMany({
    data: [{ ...message, turnId: turnId ?? message.id, createdAt }],
    skipDuplicates: true,
  });
  if (count === 1) {
    return {
      id: message.id,
      turnId: turnId ?? message.id,
      createdAt,
      isNew: true,
    };
  }

  const existing = await tx.message.findUniqueOrThrow({
    where: { id: message.id },
    select: { id: true, instanceId: true, turnId: true, createdAt: true },
  });
  if (existing.instanceId !== message.instanceId) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "This message can't be stored",
    });
  }
  return {
    id: existing.id,
    turnId: existing.turnId ?? existing.id,
    createdAt: existing.createdAt,
    isNew: false,
  };
}
