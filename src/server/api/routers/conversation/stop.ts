import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { getRunStatus } from "../trustclaw/agent/run-status";
import { getLiveRunId } from "./get-live-run-id";
import { requestStop } from "./request-stop";
import { stopInput, stopOutput } from "./stop.schema";

/**
 * Asks one reply to stop. A tap that comes late, when that reply has ended, does
 * nothing, so it can't hit the next one. Without a reply yet, the messages that
 * were about to be answered are set aside instead.
 */
export const stop = protectedProcedure
  .input(stopInput)
  .output(stopOutput)
  .mutation(async ({ ctx, input: { replyId } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    return withInstanceLock(instanceId, async (tx, instance) => {
      if (replyId) {
        const reply = await tx.message.findFirst({
          where: { id: replyId, instanceId, role: "assistant" },
          select: {
            source: true,
            runStatus: true,
            heartbeatAt: true,
            replacedAt: true,
          },
        });
        if (!reply) throw new TRPCError({ code: "NOT_FOUND" });
        const isRunning =
          getRunStatus(reply) === "running" &&
          !reply.replacedAt &&
          reply.source !== "cron";
        if (isRunning) await requestStop(tx, { instanceId, replyId });
        return { requested: isRunning };
      }

      const waiting = { instanceId, needsReply: true };
      const { count } = await tx.message.updateMany({
        where: { ...waiting, messageType: "regular" },
        data: { needsReply: false, runStatus: "stopped" },
      });
      const notes = await tx.message.updateMany({
        where: { ...waiting, messageType: "note" },
        data: { needsReply: false },
      });
      if (count + notes.count > 0) return { requested: true };

      // The reply began just before this arrived.
      const runId = getLiveRunId(instance);
      const started = runId
        ? await tx.message.findFirst({
            where: { instanceId, runId, role: "assistant", runStatus: "running" },
            orderBy: { createdAt: "desc" },
            select: { id: true },
          })
        : null;
      if (started) await requestStop(tx, { instanceId, replyId: started.id });
      return { requested: started !== null };
    });
  });
