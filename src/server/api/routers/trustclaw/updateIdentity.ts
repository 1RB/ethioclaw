import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { withInstanceLock } from "./agent/conversation/with-instance-lock";
import { saveIdentity } from "./save-identity";
import { updateIdentityInput } from "./updateIdentity.schema";

export const updateIdentity = protectedProcedure
  .input(updateIdentityInput)
  .mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const { id: instanceId } = await requireInstance(userId);
    await withInstanceLock(instanceId, (tx) =>
      saveIdentity(tx, { instanceId, userId }, input),
    );
    return { success: true };
  });
