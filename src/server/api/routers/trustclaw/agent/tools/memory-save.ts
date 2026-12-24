import { zodSchema } from "ai";
import type { Tool } from "ai";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { memorySaveSchema, type MemorySaveInput } from "./memory-save.schema";
import { storeMemory } from "./store-memory";

export function createMemorySaveTool(
  instanceId: string,
  budget: AiBudget,
): Tool<MemorySaveInput, { saved: boolean; content: string }> {
  return {
    description: "Save an important fact or observation for future reference",
    inputSchema: zodSchema(memorySaveSchema),
    execute: async ({ content }) => {
      await storeMemory(instanceId, content, budget);
      return { saved: true, content };
    },
  };
}
