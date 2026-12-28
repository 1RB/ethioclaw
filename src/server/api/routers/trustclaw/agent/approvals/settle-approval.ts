import type { MessageSource } from "~/generated/prisma/client";
import { toPrismaJson } from "../context/build-context";
import { addMessage } from "../conversation/add-message";
import { withInstanceLock } from "../conversation/with-instance-lock";
import type { AppliedEdit } from "./apply-edits";
import { continueAfterApprovals } from "./continue-after-approvals";
import { describeOutcome } from "./describe-outcome";
import type { HeldCallRun } from "./run-held-call";
import { touchMessages } from "./touch-messages";

const MAX_CHANGE_CHARS = 300;

interface SettleApprovalParams {
  instanceId: string;
  approval: {
    id: string;
    title: string;
    toolName: string;
    slugs: string[];
    source: MessageSource;
    messageId: string | null;
    input: Record<string, unknown>;
  };
  run: HeldCallRun;
  changes: AppliedEdit[];
  /** The running reply that goes on with it, if they approved it by typing. */
  continuedBy?: string;
}

function shorten(text: string): string {
  const chars = Array.from(text);
  return chars.length > MAX_CHANGE_CHARS
    ? `${chars.slice(0, MAX_CHANGE_CHARS).join("")}…`
    : text;
}

/** What the model reads about it later: what really ran, not what it asked for. */
function describeResult(
  { title }: SettleApprovalParams["approval"],
  changes: AppliedEdit[],
  { error, lines }: ReturnType<typeof describeOutcome>,
): string {
  return [
    error
      ? `They approved this, but it didn't go as planned: ${title}. ${error}`
      : `Approved and done: ${title}`,
    ...lines.map((line) => `- ${line}`),
    ...(changes.length > 0
      ? [
          "They changed it before approving, and the changed version is what ran:",
          ...changes.map(
            ({ field, from, to }) =>
              `- ${field}: "${shorten(from)}" became "${shorten(to)}"`,
          ),
        ]
      : []),
  ].join("\n");
}

/**
 * Records what became of an approved call, for its card, for Activity and for
 * the model, and lets the assistant carry on unless another one still runs.
 */
export function settleApproval({
  instanceId,
  approval,
  run: { output, isUncertain },
  changes,
  continuedBy,
}: SettleApprovalParams) {
  const outcome = describeOutcome(approval.slugs, approval.input, output);
  const { error, resultNote } = outcome;

  return withInstanceLock(instanceId, async (tx) => {
    // Read again: the same request may have been made by a newer reply since.
    const { messageId } = await tx.approval.update({
      where: { id: approval.id },
      data: {
        // Left executing with a reason, `getApprovalState` calls it interrupted.
        status: isUncertain ? "executing" : error ? "failed" : "approved",
        error,
        resultNote,
        decidedAt: new Date(),
      },
      select: { messageId: true },
    });
    const reply = messageId
      ? await tx.message.findFirst({
          where: { id: messageId, instanceId },
          select: { turnId: true },
        })
      : null;

    const content = [
      {
        type: "dynamic-tool",
        toolCallId: `approval-${approval.id}`,
        toolName: approval.toolName,
        state: "output-available",
        input: approval.input,
        output: error ? { ...output, successful: false, error } : output,
        effect: "change",
      },
      { type: "text", text: describeResult(approval, changes, outcome) },
    ];
    await addMessage(tx, {
      id: `result-${approval.id}`,
      instanceId,
      role: "assistant",
      messageType: "action_result",
      source: approval.source,
      content: toPrismaJson(content),
      ...(reply?.turnId && { turnId: reply.turnId }),
      needsReply: false,
    });

    if (messageId) await touchMessages(tx, { instanceId, ids: [messageId] });
    const { queued } = await continueAfterApprovals(tx, {
      instanceId,
      target: messageId ? { replyId: messageId } : { approvalId: approval.id },
      continuedBy,
    });
    return { error, messageId, queued, content };
  });
}
