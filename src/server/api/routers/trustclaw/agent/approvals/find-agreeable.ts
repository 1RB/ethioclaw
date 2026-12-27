import moment from "moment";
import type { Approval, Message } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";
import { toPlainRecordSafe } from "../context/build-context";
import { getRunStatus } from "../run-status";
import { storedContent, type StoredPart } from "../stored-content.schema";
import { describeChanges } from "./describe-changes";
import type { GateContext } from "./gate-context";

/** Nobody reads a card and answers it faster, so an earlier yes meant something else. */
const MIN_READ_MS = 1_000;
const MAX_CARDS = 20;
const QUESTION = /[?？؟፧\u037e]\s*["”’)\]*_]*\s*$/m;

export interface TypedMessage {
  text: string;
  createdAt: Date;
  /** The card they replied to with it, if any. */
  quotedApprovalId: string | null;
}

export interface AgreeableCard {
  approval: Approval;
  /** Index of the first message that was written with this card on screen. */
  firstMessage: number;
  /** It came with the assistant's last words before that message. */
  isNewest: boolean;
  /** For a corrected request, what it does differently from the card they saw. */
  changes: string[] | null;
}

export interface Agreeable {
  messages: TypedMessage[];
  cards: AgreeableCard[];
  /** The assistant's last words before their message had a question in them. */
  wasAsked: boolean;
}

type ReplyRow = Pick<
  Message,
  "id" | "source" | "runStatus" | "heartbeatAt" | "createdAt" | "content"
>;

const getText = (parts: StoredPart[]) =>
  parts
    .flatMap((part) => (part.type === "text" ? [part.text.trim()] : []))
    .filter(Boolean)
    .join("\n");

/** When a card could be seen first. Null if it isn't in the thread yet. */
function getShownAt(
  { createdAt }: Approval,
  reply: ReplyRow | undefined,
): Date | null {
  // A scheduled reply joins the thread once it is finished.
  if (reply?.source !== "cron") return createdAt;
  if (getRunStatus(reply) === "running") return null;
  return moment.max(moment(createdAt), moment(reply.createdAt)).toDate();
}

/**
 * What the user typed in this turn, and the cards those words can be about. Only
 * their own messages count: nothing they tapped, no note, no scheduled task. A
 * card made after their message counts only if it corrects one that they saw.
 */
export async function findAgreeable({
  instanceId,
  replyId,
}: Pick<GateContext, "instanceId" | "replyId">): Promise<Agreeable> {
  const nothing: Agreeable = { messages: [], cards: [], wasAsked: false };
  const [reply, rows] = await Promise.all([
    db.message.findFirst({
      where: { id: replyId, instanceId, role: "assistant" },
      select: { createdAt: true },
    }),
    db.message.findMany({
      where: {
        instanceId,
        role: "user",
        messageType: "regular",
        source: { not: "cron" },
        answeredById: replyId,
        deletedAt: null,
        // The server wrote what a tap asks for, and marks what was forwarded.
        contextNote: null,
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { content: true, createdAt: true, quotedApprovalId: true },
    }),
  ]);
  const messages = rows.flatMap(({ content, ...row }) => {
    const text = getText(storedContent.parse(content));
    return text ? [{ ...row, text }] : [];
  });
  const last = messages.at(-1);
  if (!reply || !last) return nothing;

  const [approvals, replaced, before] = await Promise.all([
    db.approval.findMany({
      where: {
        instanceId,
        status: "pending",
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
      take: MAX_CARDS,
    }),
    db.approval.findMany({
      where: {
        instanceId,
        status: "replaced",
        decidedAt: { gte: reply.createdAt },
      },
      orderBy: { createdAt: "asc" },
    }),
    db.message.findFirst({
      where: {
        instanceId,
        role: "assistant",
        messageType: "regular",
        replacedAt: null,
        id: { not: replyId },
        createdAt: { lt: last.createdAt },
      },
      orderBy: { createdAt: "desc" },
      select: { content: true },
    }),
  ]);
  const all = [...approvals.reverse(), ...replaced];
  const replies = await db.message.findMany({
    where: {
      instanceId,
      id: { in: all.flatMap(({ messageId }) => messageId ?? []) },
    },
    select: {
      id: true,
      source: true,
      runStatus: true,
      heartbeatAt: true,
      createdAt: true,
      content: true,
    },
  });

  const findFirstMessage = (approval: Approval): number => {
    const shownAt = getShownAt(
      approval,
      replies.find(({ id }) => id === approval.messageId),
    );
    if (!shownAt) return -1;
    const readAt = moment(shownAt).add(MIN_READ_MS, "ms");
    return messages.findIndex(({ createdAt }) => readAt.isBefore(createdAt));
  };

  const left = new Set(replaced.filter((card) => findFirstMessage(card) >= 0));
  /** The card they saw that a new one stands in for, which is the closest one. */
  const takeOriginal = ({ toolName, slugs, input }: Approval) => {
    const [closest] = [...left]
      .filter(
        (card) =>
          card.toolName === toolName && card.slugs.join() === slugs.join(),
      )
      .flatMap((card) => {
        const changes = describeChanges(
          { toolName, input: toPlainRecordSafe(card.input) },
          { toolName, input: toPlainRecordSafe(input) },
        );
        return changes ? [{ card, changes }] : [];
      })
      .sort((a, b) => a.changes.length - b.changes.length);
    if (closest) left.delete(closest.card);
    return closest;
  };

  const cards = approvals.flatMap((approval): AgreeableCard[] => {
    const seenAt = findFirstMessage(approval);
    const original =
      seenAt < 0 && approval.messageId === replyId
        ? takeOriginal(approval)
        : undefined;
    const firstMessage = original ? findFirstMessage(original.card) : seenAt;
    if (firstMessage < 0) return [];
    const shown = original?.card ?? approval;
    return [
      {
        approval,
        firstMessage,
        // Its `messageId` moves on when the same is asked for again.
        isNewest: JSON.stringify(before?.content ?? "").includes(shown.id),
        changes: original?.changes ?? null,
      },
    ];
  });
  return {
    messages,
    cards,
    wasAsked:
      before !== null &&
      QUESTION.test(getText(storedContent.parse(before.content))),
  };
}
