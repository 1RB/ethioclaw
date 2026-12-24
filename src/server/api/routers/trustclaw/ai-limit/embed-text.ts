import { embed } from "ai";
import type { AiBudget } from "./ai-budget";
import { estimateTokens } from "./call-cost";
import { EMBEDDING_PRICE } from "./model-prices";

/**
 * The only way to an embedding, as text for Postgres. It counts against the
 * budget. Whether one may start is up to the caller: inside a run it is part of a
 * step that finishes.
 */
export async function embedText(
  text: string,
  budget: AiBudget,
): Promise<string> {
  const { embedding, usage } = await embed({
    model: "openai/text-embedding-3-large",
    value: text,
    providerOptions: { openai: { dimensions: 1024 } },
  });
  // Not every provider says how many tokens it was.
  const tokens = usage.tokens || estimateTokens(text);
  await budget.add(Math.ceil(tokens * EMBEDDING_PRICE));
  return `[${embedding.join(",")}]`;
}
