import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { askForUser } from "./ask-for-user";
import { handBackInput } from "./handBack.schema";

/**
 * Gives the browser back to the assistant. It goes on once it gets a message with
 * the action `browser_done`, which the client sends after this.
 */
export const handBack = protectedProcedure
  .input(handBackInput)
  .mutation(async ({ ctx, input: { session } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    return askForUser({ action: "handBack", instanceId, session });
  });
