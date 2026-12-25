import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { storeMemory } from "../trustclaw/agent/tools/store-memory";
import { AiBudget } from "../trustclaw/ai-limit/ai-budget";
import { getMemoryRefusal } from "../trustclaw/ai-limit/describe-limit";
import { addMemoryInput } from "./addMemory.schema";
import { requireInstance } from "./require-instance";

export const addMemory = protectedProcedure
  .input(addMemoryInput)
  .mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const { id: instanceId } = await requireInstance(userId);
    const budget = new AiBudget(userId);
    const limit = await budget.check();
    if (limit) {
      const { timezone } = await db.user.findUniqueOrThrow({
        where: { id: userId },
        select: { timezone: true },
      });
      throw new TRPCError({
        code: "CONFLICT",
        message: getMemoryRefusal(limit, timezone),
      });
    }
    return { id: await storeMemory(instanceId, input.content, budget) };
  });
