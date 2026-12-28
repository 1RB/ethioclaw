import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { actInput } from "./act.schema";
import { askForUser } from "./ask-for-user";

/** What the user does on the page. What they type is never stored or logged. */
export const act = protectedProcedure
  .input(actInput)
  .mutation(async ({ ctx, input: { session, steps } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    return askForUser({ action: "act", instanceId, session, steps });
  });
