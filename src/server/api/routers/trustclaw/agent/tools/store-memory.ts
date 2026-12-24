import { embed } from "ai";
import { db } from "~/server/clients/db";

export async function storeMemory(
  instanceId: string,
  content: string,
): Promise<string> {
  const { embedding } = await embed({
    model: "openai/text-embedding-3-large",
    value: content,
    providerOptions: { openai: { dimensions: 1024 } },
  });
  const embeddingString = `[${embedding.join(",")}]`;
  const id = crypto.randomUUID();

  await db.$queryRaw`
    INSERT INTO composio_claw_memory (id, "instanceId", content, embedding, "createdAt")
    VALUES (${id}, ${instanceId}, ${content}, ${embeddingString}::vector, NOW())
  `;
  return id;
}
