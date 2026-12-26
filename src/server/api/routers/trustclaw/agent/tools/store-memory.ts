import { db } from "~/server/clients/db";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { embedText } from "../../ai-limit/embed-text";

/** Saved first, so that nothing is lost when no embedding can be made. */
export async function storeMemory(
  instanceId: string,
  content: string,
  budget: AiBudget,
): Promise<string> {
  const { id } = await db.memory.create({
    data: { instanceId, content },
    select: { id: true },
  });
  const embedding = await embedText(content, budget);
  if (embedding) {
    await db.$executeRaw`
      UPDATE composio_claw_memory SET embedding = ${embedding}::vector WHERE id = ${id}
    `;
  }
  return id;
}
