import moment from "moment";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { disconnectApps } from "../toolkits/connected-accounts";
import { deleteInstanceOutput } from "./deleteInstance.schema";

/** Someone is watching a spinner. What is left can be tried again afterwards. */
const DISCONNECT_LIMIT_MS = 6_000;

export const deleteInstance = protectedProcedure
  .output(deleteInstanceOutput)
  .mutation(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const { id: instanceId } = await requireInstance(userId);
    const stillConnected = await disconnectApps(userId, {
      timeoutMs: DISCONNECT_LIMIT_MS,
    });

    await db.$transaction(async (tx) => {
      await tx.message.deleteMany({ where: { instanceId } });
      await tx.cronJob.deleteMany({ where: { instanceId } });
      await tx.$queryRaw`DELETE FROM composio_claw_memory WHERE "instanceId" = ${instanceId}`;
      // Belongs to the user, so it doesn't go with the instance. Left behind, its
      // answers would shape the next assistant.
      await tx.onboardingState.deleteMany({ where: { userId } });
      await tx.composioClawInstance.deleteMany({ where: { id: instanceId } });
      await tx.user.update({
        where: { id: userId },
        data: { assistantDeletedAt: moment().toDate() },
      });
    });
    return { stillConnected };
  });
