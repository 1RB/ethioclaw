import { z } from "zod";
import { db } from "~/server/clients/db";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { embedText } from "../../ai-limit/embed-text";
import { embedMissing } from "./embed-missing";
import { findByWords } from "./find-by-words";

const FILLING_MS = 1_500;

const memoryRow = z.object({ content: z.string() });

/**
 * The closest memories, best first. How close is not a measure of whether they
 * fit: with this model even unrelated texts are rather close, so the reader judges.
 */
export async function findMemories(
  instanceId: string,
  query: string,
  budget: AiBudget,
  limit: number,
): Promise<string[]> {
  const hasMemories = await db.memory.findFirst({
    where: { instanceId },
    select: { id: true },
  });
  if (!hasMemories) return [];

  const embedding = await embedText(query, budget);
  if (!embedding) return findByWords(instanceId, query, limit);

  // Usually done in time. What isn't goes on, or is made up for next time.
  const filling = embedMissing(instanceId, budget).catch((error) =>
    console.error("[memory]", error),
  );
  await Promise.race([
    filling,
    new Promise((resolve) => setTimeout(resolve, FILLING_MS)),
  ]);
  const rows = z.array(memoryRow).parse(
    await db.$queryRaw`
      SELECT content
      FROM composio_claw_memory
      WHERE "instanceId" = ${instanceId}
      ORDER BY embedding <=> ${embedding}::vector NULLS LAST
      LIMIT ${limit}
    `,
  );
  return rows.map(({ content }) => content);
}
