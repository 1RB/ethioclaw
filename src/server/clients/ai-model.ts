import { createFireworks } from "@ai-sdk/fireworks";
import { wrapLanguageModel } from "ai";
import { env } from "~/env";
import { getUsedModel } from "~/server/api/routers/trustclaw/allowed-models.schema";
import type { AiBudget } from "~/server/api/routers/trustclaw/ai-limit/ai-budget";
import { meterCalls } from "~/server/api/routers/trustclaw/ai-limit/meter-calls";

const fireworksProvider = createFireworks({
  apiKey: env.FIREWORKS_API_KEY,
});

/**
 * The only way to a language model. Each of its calls counts against the budget,
 * and none starts once that is used up.
 */
export function resolveModel(modelId: string, budget: AiBudget) {
  const usedId = getUsedModel(modelId);
  return wrapLanguageModel({
    model: fireworksProvider(usedId),
    middleware: meterCalls(usedId, budget),
  });
}
