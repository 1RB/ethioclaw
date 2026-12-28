import {
  createAnthropic,
  type AnthropicLanguageModelOptions,
} from "@ai-sdk/anthropic";
import { defaultSettingsMiddleware, wrapLanguageModel } from "ai";
import { env } from "~/env";
import { getUsedModel } from "~/server/api/routers/trustclaw/allowed-models.schema";
import type { AiBudget } from "~/server/api/routers/trustclaw/ai-limit/ai-budget";
import { meterCalls } from "~/server/api/routers/trustclaw/ai-limit/meter-calls";
import { inlineFiles } from "~/server/files/inline-files";
import { leaveOutPhotos } from "./leave-out-photos";
import { validToolInputs } from "./valid-tool-inputs";

/** Vercel refuses requests over 4.5 MB. */
const MAX_BODY_BYTES = 4_300_000;

/**
 * The worker has no key: its calls go through the app, which adds it. The app also
 * puts in the files that a request only names.
 */
const anthropicProvider =
  env.IS_WORKER === "true"
    ? createAnthropic({
        baseURL: new URL("/api/worker/claude", env.NEXT_PUBLIC_APP_URL).href,
        authToken: env.CRON_SECRET,
        fetch: (url, init) =>
          fetch(url, {
            ...init,
            body:
              typeof init?.body === "string"
                ? leaveOutPhotos(init.body, MAX_BODY_BYTES)
                : init?.body,
          }),
      })
    : createAnthropic({
        apiKey: env.ANTHROPIC_API_KEY,
        fetch: async (url, init) =>
          fetch(url, {
            ...init,
            body:
              typeof init?.body === "string"
                ? await inlineFiles(init.body)
                : init?.body,
          }),
      });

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
