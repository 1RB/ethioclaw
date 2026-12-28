import { protectedProcedure } from "~/server/api/trpc";
import { storeMemory } from "../trustclaw/agent/tools/store-memory";
import { AiBudget } from "../trustclaw/ai-limit/ai-budget";
import { addMemoryInput } from "./addMemory.schema";
import { requireInstance } from "./require-instance";

export const addMemory = protectedProcedure
  .input(addMemoryInput)
  .mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const { id: instanceId } = await requireInstance(userId);
    const budget = new AiBudget(userId);
    return { id: await storeMemory(instanceId, input.content, budget) };
  });
