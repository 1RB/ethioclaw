import { after } from "next/server";
import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { notifyInstance } from "~/server/push/notify-instance";
import { ensureAnswered } from "../conversation/ensure-answered";
import { decideRequest } from "../trustclaw/agent/approvals/decide-request";
import { runDecided } from "../trustclaw/agent/approvals/run-decided";
import { decideApprovalInput } from "./decideApproval.schema";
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
      const decided = await decideRequest({
        instanceId,
        id,
        decision,
        expectedHash,
        edits,
      });

      if (decision === "deny") {
        if (decided.queued) ensureAnswered(instanceId);
        return {
          status: "denied" as const,
          error: null,
        };
      }

      const { error, messageId, queued } = await runDecided({
        instanceId,
        decided,
        secrets,
        typed,
        shouldRemember,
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
