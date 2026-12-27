import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { askForUser } from "./ask-for-user";
import { takeOverInput } from "./takeOver.schema";

/** The user has the browser to themselves until they hand it back. */
export const takeOver = protectedProcedure
  .input(takeOverInput)
  .mutation(async ({ ctx, input: { session } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    return askForUser({ action: "takeOver", instanceId, session });
  });
