import { after } from "next/server";
import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { describedFill } from "~/server/browser/browser-call.schema";
import { notifyInstance } from "~/server/push/notify-instance";
import { noteSignIn } from "~/server/saved-logins/note-sign-in";
import { ensureAnswered } from "../conversation/ensure-answered";
import { applyEdits } from "../trustclaw/agent/approvals/apply-edits";
import { classifyToolCall } from "../trustclaw/agent/approvals/classify-tool-call";
import { continueAfterApprovals } from "../trustclaw/agent/approvals/continue-after-approvals";
import { describeEditedCall } from "../trustclaw/agent/approvals/describe-edited-call";
import { describeRefusal } from "../trustclaw/agent/approvals/describe-refusal";
import { hashCall } from "../trustclaw/agent/approvals/hash-call";
import { runHeldCall } from "../trustclaw/agent/approvals/run-held-call";
import { settleApproval } from "../trustclaw/agent/approvals/settle-approval";
import { stripLegacyTitle } from "../trustclaw/agent/approvals/strip-legacy-title";
import { touchMessages } from "../trustclaw/agent/approvals/touch-messages";
import {
  toPlainRecordSafe,
  toPrismaJson,
} from "../trustclaw/agent/context/build-context";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { decideApprovalInput } from "./decideApproval.schema";
import { getApprovalState } from "./get-approval-state";
import { requireInstance } from "./require-instance";
import { requireSecrets } from "./require-secrets";

export const decideApproval = protectedProcedure
  .input(decideApprovalInput)
  .mutation(
    async ({
      ctx,
      input: {
        id,
        decision,
        expectedHash,
        edits = [],
        secrets: typed,
        shouldRemember = false,
      },
    }) => {
      const { id: instanceId } = await requireInstance(ctx.session.user.id);
      if (edits.length > 0 && decision === "deny") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Changes need the request they were made to",
        });
      }

      const secrets =
        decision === "approve"
          ? await requireSecrets(instanceId, id, typed)
          : [];

      const decided = await withInstanceLock(instanceId, async (tx) => {
        const approval = await tx.approval.findFirst({
          where: { id, instanceId },
        });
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
        if (messageId)
          await touchMessages(tx, { instanceId, ids: [messageId] });
        const { queued } =
          decision === "deny" && messageId
            ? await continueAfterApprovals(tx, {
                instanceId,
                target: { replyId: messageId },
              })
            : { queued: false };
        return { ...approval, title, input: callInput, changes, queued };
      });

      if (decision === "deny") {
        if (decided.queued) ensureAnswered(instanceId);
        return {
          status: "denied" as const,
          error: null,
        };
      }

      const run = await runHeldCall({ ...decided, secrets });
      const form = describedFill.safeParse(decided.input);
      const output = form.success
        ? await noteSignIn(instanceId, {
            form: form.data,
            typed: typed ?? [],
            shouldRemember,
            output: run.output,
          })
        : run.output;
      const { error, messageId, queued } = await settleApproval({
        instanceId,
        approval: decided,
        run: { ...run, output },
        changes: decided.changes,
      });

      if (queued) ensureAnswered(instanceId);
      if (error) {
        after(() =>
          notifyInstance({ instanceId, reason: "action_failed", messageId }),
        );
      }
      return {
        status: error ? ("failed" as const) : ("approved" as const),
        error,
      };
    },
  );
