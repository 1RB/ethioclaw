import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { deletePanelInput } from "./deletePanel.schema";
import { requireInstance } from "./require-instance";

export const deletePanel = protectedProcedure
  .input(deletePanelInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    await db.panel.deleteMany({ where: { id: input.id, instanceId } });
    return { id: input.id };
  });
