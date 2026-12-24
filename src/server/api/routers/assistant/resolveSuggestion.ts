import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "./require-instance";
import { resolveSuggestionInput } from "./resolveSuggestion.schema";

export const resolveSuggestion = protectedProcedure
  .input(resolveSuggestionInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    await db.suggestion.updateMany({
      where: { id: input.id, instanceId },
      data: { status: input.status },
    });
    return { id: input.id };
  });
