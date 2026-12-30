import { z } from "zod";

/** Each of them reads photos and calls tools. */
export const allowedModelSchema = z.enum([
  "claude-sonnet-5-6",
  "claude-haiku-5-5",
]);
export type AllowedModel = z.infer<typeof allowedModelSchema>;

export const MODEL_NAMES: Record<AllowedModel, string> = {
  "claude-sonnet-5-6": "Claude Sonnet 5.6",
  "claude-haiku-5-5": "Claude Haiku 5.5",
};

/** The same as the default in the Prisma schema. */
export const DEFAULT_MODEL: AllowedModel = "claude-sonnet-5-6";

/** Models from before that were chosen because they use less of the day's limit. */
const FORMER_CHEAP_MODELS = [
  "accounts/fireworks/models/deepseek-v4p1-flash",
  "accounts/fireworks/models/glm-5p3-flash",
];

/** What runs for a stored choice. It can be of a model that isn't offered anymore. */
export function getUsedModel(stored: string): AllowedModel {
  if (FORMER_CHEAP_MODELS.includes(stored)) return "claude-haiku-5-5";
  return allowedModelSchema.catch(DEFAULT_MODEL).parse(stored);
}
