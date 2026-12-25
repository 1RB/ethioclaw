import {
  createAnthropic,
  type AnthropicLanguageModelOptions,
} from "@ai-sdk/anthropic";
import { defaultSettingsMiddleware, wrapLanguageModel } from "ai";
import { env } from "~/env";
import { getUsedModel } from "~/server/api/routers/trustclaw/allowed-models.schema";
import type { AiBudget } from "~/server/api/routers/trustclaw/ai-limit/ai-budget";
import { meterCalls } from "~/server/api/routers/trustclaw/ai-limit/meter-calls";
import { validToolInputs } from "./valid-tool-inputs";

const anthropicProvider = createAnthropic({ apiKey: env.ANTHROPIC_API_KEY });

/** So that one answer can't use up a day. It includes what the model thinks. */
const MAX_OUTPUT_TOKENS = 16_000;

const SETTINGS = {
  // Texting should feel quick. The models still think where a task needs it.
  effort: "low",
  // Each step of a run then pays a fraction for what the step before it sent.
  cacheControl: { type: "ephemeral" },
} satisfies AnthropicLanguageModelOptions;

/**
 * The only way to a language model. Each of its calls counts against the budget,
 * and none starts once that is used up.
 */
export function resolveModel(modelId: string, budget: AiBudget) {
  const usedId = getUsedModel(modelId);
  return wrapLanguageModel({
    model: anthropicProvider(usedId),
    middleware: [
      defaultSettingsMiddleware({
        settings: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          providerOptions: { anthropic: SETTINGS },
        },
      }),
      validToolInputs,
      meterCalls(usedId, budget),
    ],
  });
}
