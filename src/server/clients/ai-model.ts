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
import { fetchWithOwnKey } from "~/server/own-key/fetch-with-own-key";
import { KEY_OWNER_HEADER } from "~/server/own-key/claude-url";
import { leaveOutPhotos } from "./leave-out-photos";
import { validToolInputs } from "./valid-tool-inputs";

/** Vercel refuses requests over 4.5 MB. */
const MAX_BODY_BYTES = 4_300_000;

/**
 * The worker has no key: its calls go through the app, which adds it. The app also
 * puts in the files that a request only names. With `keyOwner` it is the key that
 * this user brought.
 */
function createProvider(keyOwner?: string) {
  return env.IS_WORKER === "true"
    ? createAnthropic({
        baseURL: new URL("/api/worker/claude", env.NEXT_PUBLIC_APP_URL).href,
        authToken: env.CRON_SECRET,
        headers: keyOwner ? { [KEY_OWNER_HEADER]: keyOwner } : undefined,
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
        // Their own one is put in as late as possible
        apiKey: keyOwner ? "own" : env.ANTHROPIC_API_KEY,
        fetch: async (url, init) => {
          const request = {
            ...init,
            body:
              typeof init?.body === "string"
                ? await inlineFiles(init.body)
                : init?.body,
          };
          return keyOwner
            ? fetchWithOwnKey(keyOwner, url, request)
            : fetch(url, request);
        },
      });
}

const appProvider = createProvider();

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
 * and none starts once that is used up, unless the user has a key of their own.
 */
export function resolveModel(modelId: string, budget: AiBudget) {
  const usedId = getUsedModel(modelId);
  const appModel = appProvider(usedId);
  return wrapLanguageModel({
    model: appModel,
    middleware: [
      defaultSettingsMiddleware({
        settings: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          providerOptions: { anthropic: SETTINGS },
        },
      }),
      validToolInputs,
      meterCalls(usedId, budget, {
        app: appModel,
        own: createProvider(budget.userId)(usedId),
      }),
    ],
  });
}
