import type { AllowedModel } from "../allowed-models.schema";

/** US dollars per million tokens, which is also millionths of a dollar per token. */
export interface ModelPrice {
  input: number;
  cachedInput: number;
  output: number;
}

/**
 * Fireworks' standard serverless prices, checked on 2026-12-24 through search
 * results and a published price list, as its own page couldn't be opened. Compare
 * with https://docs.fireworks.ai/serverless/pricing when a model is added.
 */
const MODEL_PRICES: Record<AllowedModel, ModelPrice> = {
  "accounts/fireworks/models/kimi-k3p1-pro": {
    input: 2,
    cachedInput: 0.2,
    output: 10,
  },
  "accounts/fireworks/models/deepseek-v4p1-flash": {
    input: 0.3,
    cachedInput: 0.006,
    output: 1.2,
  },
  "accounts/fireworks/models/glm-5p3-flash": {
    input: 0.15,
    cachedInput: 0.03,
    output: 0.5,
  },
};

/** OpenAI's price for text-embedding-3-large, which the AI Gateway passes on. */
export const EMBEDDING_PRICE = 0.13;

const prices = Object.values(MODEL_PRICES);
const HIGHEST_PRICE: ModelPrice = {
  input: Math.max(...prices.map(({ input }) => input)),
  cachedInput: Math.max(...prices.map(({ cachedInput }) => cachedInput)),
  output: Math.max(...prices.map(({ output }) => output)),
};

/** A model that isn't in the table counts as the most expensive one. */
export function getModelPrice(modelId: string): ModelPrice {
  return (
    new Map<string, ModelPrice>(Object.entries(MODEL_PRICES)).get(modelId) ??
    HIGHEST_PRICE
  );
}
