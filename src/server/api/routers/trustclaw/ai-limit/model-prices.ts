import type { AllowedModel } from "../allowed-models.schema";

/** US dollars per million tokens, which is also millionths of a dollar per token. */
export interface ModelPrice {
  input: number;
  cachedInput: number;
  /** For what is kept for 5 minutes, so that the next call can read it. */
  cacheWrite: number;
  output: number;
}

interface ModelPrices {
  usual: ModelPrice;
  /** For the whole call once its prompt has more tokens than `above`. */
  long?: { above: number; price: ModelPrice };
}

/**
 * From https://platform.claude.com/docs/en/about-claude/pricing on 2026-12-25.
 * Compare with it when a model is added.
 */
const MODEL_PRICES: Record<AllowedModel, ModelPrices> = {
  "claude-sonnet-5-6": {
    usual: { input: 2, cachedInput: 0.1, cacheWrite: 2.5, output: 10 },
  },
  "claude-haiku-5-5": {
    usual: { input: 0.1, cachedInput: 0.01, cacheWrite: 0.125, output: 0.5 },
    long: {
      above: 100_000,
      price: { input: 0.5, cachedInput: 0.05, cacheWrite: 0.625, output: 2.5 },
    },
  },
};

/** OpenAI's price for text-embedding-3-large, which the AI Gateway passes on. */
export const EMBEDDING_PRICE = 0.13;

export function getModelPrice(
  modelId: AllowedModel,
  promptTokens: number,
): ModelPrice {
  const { usual, long } = MODEL_PRICES[modelId];
  return long && promptTokens > long.above ? long.price : usual;
}
