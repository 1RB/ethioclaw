import { db } from "~/server/clients/db";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { embedText } from "../../ai-limit/embed-text";

export async function storeMemory(
  instanceId: string,
  content: string,
  budget: AiBudget,
): Promise<string> {
  const embedding = await embedText(content, budget);
  const id = crypto.randomUUID();

  await db.$queryRaw`
    INSERT INTO composio_claw_memory (id, "instanceId", content, embedding, "createdAt")
    VALUES (${id}, ${instanceId}, ${content}, ${embedding}::vector, NOW())
  `;
  return id;
}
