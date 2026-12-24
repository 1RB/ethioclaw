import type { Prisma } from "~/generated/prisma/client";

/** All that `toThreadMessage` needs but the content, which can be megabytes. */
export const threadRowSelect = {
  id: true,
  role: true,
  source: true,
  messageType: true,
  runStatus: true,
  heartbeatAt: true,
  turnId: true,
  guard: true,
  needsReply: true,
  answeredById: true,
  replyToId: true,
  quotedMessageId: true,
  quotedBubbleKey: true,
  quotedApprovalId: true,
  quotedText: true,
  contextNote: true,
  editedAt: true,
  deletedAt: true,
  replacedAt: true,
  createdAt: true,
  updatedAt: true,
  reactions: { select: { actor: true, bubbleKey: true, emoji: true } },
} satisfies Prisma.MessageSelect;

/** The columns `toThreadMessage` needs. */
export const threadMessageSelect = {
  ...threadRowSelect,
  content: true,
} satisfies Prisma.MessageSelect;

export type ThreadMessageRow = Prisma.MessageGetPayload<{
  select: typeof threadMessageSelect;
}>;
