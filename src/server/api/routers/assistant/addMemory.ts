import { protectedProcedure } from "~/server/api/trpc";
import { storeMemory } from "../trustclaw/agent/tools/store-memory";
import { addMemoryInput } from "./addMemory.schema";
import { requireInstance } from "./require-instance";

export const addMemory = protectedProcedure
  .input(addMemoryInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    return { id: await storeMemory(instanceId, input.content) };
  });
