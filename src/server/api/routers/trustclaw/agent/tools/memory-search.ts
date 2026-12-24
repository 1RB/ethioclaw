import { z } from "zod";
import { zodSchema } from "ai";
import type { Tool } from "ai";
import { db } from "~/server/clients/db";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { embedText } from "../../ai-limit/embed-text";
import {
  memorySearchSchema,
  type MemorySearchInput,
} from "./memory-search.schema";

const memorySearchResultRow = z.object({
  id: z.string(),
  content: z.string(),
  similarity: z.number(),
});

const memoryContextRow = z.object({
  content: z.string(),
  similarity: z.number(),
});

export function createMemorySearchTool(
  instanceId: string,
  budget: AiBudget,
): Tool<
  MemorySearchInput,
  {
    found: boolean;
    memories: Array<{ content: string; relevance: number }>;
  }
> {
  return {
    description: "Search your memory for relevant past information",
    inputSchema: zodSchema(memorySearchSchema),
    execute: async ({ query, maxResults }) => {
      const limit = maxResults ?? 5;
      const embedding = await embedText(query, budget);

      const results = z.array(memorySearchResultRow).parse(
        await db.$queryRaw`
          SELECT id, content, 1 - (embedding <=> ${embedding}::vector) AS similarity
          FROM composio_claw_memory
          WHERE "instanceId" = ${instanceId}
          ORDER BY embedding <=> ${embedding}::vector
          LIMIT ${limit}
        `,
      );

      const filtered = results.filter((r) => r.similarity > 0.5);

      return {
        found: filtered.length > 0,
        memories: filtered.map((r) => ({
          content: r.content,
          relevance: Math.round(r.similarity * 100) / 100,
        })),
      };
    },
  };
}

export async function searchMemoriesForContext(
  instanceId: string,
  query: string,
  budget: AiBudget,
  maxResults = 5,
): Promise<string[]> {
  try {
    const hasMemories = await db.memory.findFirst({
      where: { instanceId },
      select: { id: true },
    });
    if (!hasMemories) return [];

    const embedding = await embedText(query, budget);

    const results = z.array(memoryContextRow).parse(
      await db.$queryRaw`
        SELECT content, 1 - (embedding <=> ${embedding}::vector) AS similarity
        FROM composio_claw_memory
        WHERE "instanceId" = ${instanceId}
        ORDER BY embedding <=> ${embedding}::vector
        LIMIT ${maxResults}
      `,
    );

    return results.filter((r) => r.similarity > 0.5).map((r) => r.content);
  } catch {
    return [];
  }
}
