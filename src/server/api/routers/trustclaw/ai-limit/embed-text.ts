import { createEmbedding } from "~/server/clients/embedding-model";
import type { AiBudget } from "./ai-budget";
import { estimateTokens } from "./call-cost";
import { EMBEDDING_PRICE } from "./model-prices";

/**
 * The only way to an embedding, as text for Postgres. It counts against the
 * budget. Null if there is none right now, such as when the free amount of the day
 * is used up. Memories work without, only less well.
 */
export async function embedText(
  text: string,
  budget: AiBudget,
): Promise<string | null> {
  if (!budget.hasRoomForExtras) return null;
  try {
    const result = await createEmbedding(text);
    if (!result) return null;
    const { embedding, tokens: counted } = result;
    const tokens = counted || estimateTokens(text);
    await budget.add(Math.ceil(tokens * EMBEDDING_PRICE));
    return `[${embedding.join(",")}]`;
  } catch (error) {
    console.error("[memory]", error);
    return null;
  }
}
