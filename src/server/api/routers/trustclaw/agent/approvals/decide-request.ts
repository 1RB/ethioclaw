import { TRPCError } from "@trpc/server";
import type { ApprovalEdit } from "../../../assistant/decideApproval.schema";
import { getApprovalState } from "../../../assistant/get-approval-state";
import { toPlainRecordSafe, toPrismaJson } from "../context/build-context";
import { withInstanceLock } from "../conversation/with-instance-lock";
import { applyEdits } from "./apply-edits";
import { canStillAct } from "./can-still-act";
import { classifyToolCall } from "./classify-tool-call";
import { continueAfterApprovals } from "./continue-after-approvals";
import { describeEditedCall } from "./describe-edited-call";
import { describeRefusal } from "./describe-refusal";
import type { GateContext } from "./gate-context";
import { hashCall } from "./hash-call";
import { stripLegacyTitle } from "./strip-legacy-title";
import { touchMessages } from "./touch-messages";

interface DecideRequestParams {
  instanceId: string;
  id: string;
  decision: "approve" | "deny";
  /** `inputHash` of the request as it was shown. */
  expectedHash: string;
  edits?: ApprovalEdit[];
  /** The run that heard their yes. It has to be allowed to act still. */
  heardBy?: Pick<GateContext, "replyId" | "runId" | "turnId">;
  /** The corrected card that their yes was about. It counts for one request. */
  agreedCardId?: string;
}

/**
 * Records a decision about exactly the request that was shown, whether they
 * tapped the card or wrote it. After "approve", nobody else can run it any more,
 * so `runDecided` has to follow. Throws a TRPCError if it can't be decided.
 */
export function decideRequest({
  instanceId,
  id,
  decision,
  expectedHash,
  edits = [],
  heardBy,
  agreedCardId,
}: DecideRequestParams) {
  return withInstanceLock(instanceId, async (tx) => {
    if (heardBy && !(await canStillAct(tx, { instanceId, ...heardBy }))) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "They sent something newer first. Nothing was done.",
      });
    }
    const isUsed =
      agreedCardId !== undefined &&
      (await tx.approval.count({ where: { instanceId, agreedCardId } })) > 0;
    if (isUsed) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Their yes was used for another request already.",
      });
    }
    const approval = await tx.approval.findFirst({ where: { id, instanceId } });
    if (!approval) throw new TRPCError({ code: "NOT_FOUND" });

    const stored = toPlainRecordSafe(approval.input);
    const { input, changes } = applyEdits(approval.toolName, stored, edits);
    const isEdited = changes.length > 0;
    const { slugs } = classifyToolCall(approval.toolName, input);
    if (isEdited && slugs.join() !== approval.slugs.join()) {
      throw new TRPCError({ code: "BAD_REQUEST" });
    }

    const title = isEdited
      ? describeEditedCall(approval.slugs, input)
      : stripLegacyTitle(approval.title, approval.slugs);
    // The assistant's sentence was about the old version.
    const callInput =
      isEdited && "thought" in input ? { ...input, thought: title } : input;

    // The status check and the write are one statement, so a double tap or a
    // second device can never run the same action twice.
    const { count } = await tx.approval.updateMany({
      where: {
        id,
        instanceId,
        status: "pending",
        expiresAt: { gt: new Date() },
        inputHash: expectedHash,
      },
      data: {
        status: decision === "approve" ? "executing" : "denied",
        decidedAt: new Date(),
        agreedCardId,
        ...(isEdited && {
          title,
          input: toPrismaJson(callInput),
          inputHash: hashCall(approval.toolName, callInput),
          originalInput: toPrismaJson(stored),
        }),
      },
    });
    if (count === 0) {
      throw new TRPCError({
        code: "CONFLICT",
        message: describeRefusal(getApprovalState(approval)),
      });
    }

    const { messageId } = approval;
    if (messageId) await touchMessages(tx, { instanceId, ids: [messageId] });
    const { queued } =
      decision === "deny" && messageId
        ? await continueAfterApprovals(tx, {
            instanceId,
            target: { replyId: messageId },
          })
        : { queued: false };
    return { ...approval, title, input: callInput, changes, queued };
  });
}

export type DecidedRequest = Awaited<ReturnType<typeof decideRequest>>;
