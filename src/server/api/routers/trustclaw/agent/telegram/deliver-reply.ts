import { db } from "~/server/clients/db";
import { isTelegramConfigured } from "~/server/clients/telegram";
import { getApprovalState } from "../../../assistant/get-approval-state";
import { stripLegacyTitle } from "../approvals/strip-legacy-title";
import { hasReacted } from "../conversation/has-reacted";
import { getTurnRecords } from "../conversation/get-turn-records";
import { getRunStatus } from "../run-status";
import { storedContent } from "../stored-content.schema";
import { describeReply } from "./describe-reply";
import { getSentFiles } from "./get-sent-files";
import { mirrorReaction } from "./mirror-reaction";
import { sendFiles } from "./send-files";
import { sendToTelegram } from "./send-to-telegram";

interface DeliverReplyParams {
  instanceId: string;
  replyId: string;
}

async function describe({ instanceId, replyId }: DeliverReplyParams) {
  const reply = await db.message.findFirstOrThrow({
    where: { id: replyId, instanceId },
    select: {
      content: true,
      runStatus: true,
      heartbeatAt: true,
      turnId: true,
      createdAt: true,
    },
  });
  const [approvals, [turn], message] = await Promise.all([
    db.approval.findMany({
      where: { instanceId, messageId: replyId },
      orderBy: { createdAt: "asc" },
      select: {
        title: true,
        slugs: true,
        status: true,
        expiresAt: true,
        decidedAt: true,
      },
    }),
    getTurnRecords(db, { instanceId, targets: [{ replyId }] }),
    db.message.findFirst({
      where: {
        instanceId,
        role: "user",
        messageType: "regular",
        turnId: reply.turnId,
        createdAt: { lt: reply.createdAt },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        reactions: { where: { actor: "assistant" }, select: { emoji: true } },
      },
    }),
  ]);
  const parts = storedContent.parse(reply.content);
  const emoji = message?.reactions[0]?.emoji ?? null;
  // Without one on this message, `react` put it on an earlier one.
  const isShown =
    message && emoji
      ? await mirrorReaction({ instanceId, messageId: message.id, emoji })
      : hasReacted(parts);
  const files = getSentFiles(parts);
  const text = describeReply({
    id: replyId,
    hasFiles: files.length > 0,
    status: getRunStatus(reply),
    parts,
    record: turn?.replies[0]?.record ?? null,
    waiting: approvals
      .filter((approval) => getApprovalState(approval) === "pending")
      .map(({ title, slugs }) => stripLegacyTitle(title, slugs)),
    reaction: emoji,
    isReactionShown: isShown === true,
  });
  return { text, files };
}

/**
 * Sends a finished reply to the linked chat, once, whichever process gets there.
 * Never throws: the reply is in the app either way.
 */
export async function deliverReply(params: DeliverReplyParams): Promise<void> {
  const { instanceId, replyId } = params;
  if (!isTelegramConfigured()) return;
  try {
    const { telegramChatId } = await db.composioClawInstance.findUniqueOrThrow({
      where: { id: instanceId },
      select: { telegramChatId: true },
    });
    if (!telegramChatId) return;

    const { count } = await db.message.updateMany({
      where: { id: replyId, instanceId, telegramDeliveredAt: null },
      data: { telegramDeliveredAt: new Date() },
    });
    if (count === 0) return;
    try {
      const { text, files } = await describe(params);
      await sendToTelegram(telegramChatId, text);
      // What it asks for can be answered from now on.
      await db.message.updateMany({
        where: { id: replyId, instanceId },
        data: { telegramDeliveredAt: new Date() },
      });
      await sendFiles(telegramChatId, instanceId, files);
    } catch (error) {
      await db.message.updateMany({
        where: { id: replyId, instanceId },
        data: { telegramDeliveredAt: null },
      });
      throw error;
    }
  } catch (error) {
    console.error("[telegram] delivering a reply failed:", error);
  }
}
