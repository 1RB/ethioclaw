import {
  allowedModelSchema,
  type AllowedModel,
} from "~/server/api/routers/trustclaw/allowed-models.schema";
import type { OwnKeyProblem } from "~/server/api/routers/trustclaw/ai-limit/ai-usage.schema";
import { getRefusal } from "~/server/api/routers/trustclaw/ai-limit/get-refusal";
import { CLAUDE_MESSAGES_URL } from "./claude-url";

const TIMEOUT_MS = 15_000;
const TOO_MANY_STATUS = 429;

/**
 * `no_access` is a key that is fine but can't be used here, such as one without a
 * workspace or without one of the models. `no_answer` says nothing about the key.
 */
export type KeyCheck = "works" | OwnKeyProblem | "no_access" | "no_answer";

/** From the one that matters most to the one that matters least. */
const BY_WEIGHT: KeyCheck[] = [
  "refused",
  "no_credit",
  "no_access",
  "no_answer",
  "works",
];

async function askModel(key: string, model: AllowedModel): Promise<KeyCheck> {
  try {
    const answer = await fetch(CLAUDE_MESSAGES_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "anthropic-version": "2023-06-01",
        "x-api-key": key,
      },
      body: JSON.stringify({
        model,
        max_tokens: 1,
        messages: [{ role: "user", content: "Hi" }],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (answer.ok) return "works";
    const refusal = getRefusal(answer.status, await answer.text());
    if (refusal) return refusal;
    // It knows the key, which only has too much to do right now
    if (answer.status === TOO_MANY_STATUS) return "works";
    return answer.status < 500 ? "no_access" : "no_answer";
  } catch {
    return "no_answer";
  }
}

/**
 * Whether Claude answers with this key, with each model that is used here. Only a
 * real answer shows that there is credit, so it has one word written by each.
 */
export async function checkKey(key: string): Promise<KeyCheck> {
  const checks = await Promise.all(
    allowedModelSchema.options.map((model) => askModel(key, model)),
  );
  return BY_WEIGHT.find((check) => checks.includes(check)) ?? "no_answer";
}
