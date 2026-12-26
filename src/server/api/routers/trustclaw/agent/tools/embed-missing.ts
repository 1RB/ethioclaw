import { z } from "zod";
import { db } from "~/server/clients/db";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { embedText } from "../../ai-limit/embed-text";

const MAX_AT_ONCE = 10;

const missingRow = z.object({ id: z.string(), content: z.string() });

/** For memories that were saved while no embedding could be made. */
export async function embedMissing(
  instanceId: string,
  budget: AiBudget,
): Promise<void> {
  const missing = z.array(missingRow).parse(
    await db.$queryRaw`
      SELECT id, content
      FROM composio_claw_memory
      WHERE "instanceId" = ${instanceId} AND embedding IS NULL
      ORDER BY "createdAt" DESC
      LIMIT ${MAX_AT_ONCE}
    `,
  );
  await Promise.all(
    missing.map(async ({ id, content }) => {
      const embedding = await embedText(content, budget);
      if (!embedding) return;
      await db.$executeRaw`
        UPDATE composio_claw_memory SET embedding = ${embedding}::vector WHERE id = ${id}
      `;
    }),
  );
}
