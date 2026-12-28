import { zodSchema } from "ai";
import type { Tool } from "ai";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { findMemories } from "./find-memories";
import {
  memorySearchSchema,
  type MemorySearchInput,
} from "./memory-search.schema";

const DEFAULT_COUNT = 8;
/** They come along with every message. */
const CONTEXT_COUNT = 5;

export function createMemorySearchTool(
  instanceId: string,
  budget: AiBudget,
): Tool<MemorySearchInput, { found: boolean; memories: string[] }> {
  return {
    description:
      "Search your memory for past information. Returns the closest memories, best first, which may not fit",
    inputSchema: zodSchema(memorySearchSchema),
    execute: async ({ query, maxResults }) => {
      const memories = await findMemories(
        instanceId,
        query,
        budget,
        maxResults ?? DEFAULT_COUNT,
      );
      return { found: memories.length > 0, memories };
    },
  };
}

export async function searchMemoriesForContext(
  instanceId: string,
  query: string,
  budget: AiBudget,
): Promise<string[]> {
  try {
    return await findMemories(instanceId, query, budget, CONTEXT_COUNT);
  } catch (error) {
    console.error("[memory] nothing for this message:", error);
    return [];
  }
}
