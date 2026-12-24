import { z } from "zod";

/** Each of them reads photos and calls tools. */
export const allowedModelSchema = z.enum([
  "accounts/fireworks/models/kimi-k3p1-pro",
  "accounts/fireworks/models/deepseek-v4p1-flash",
  "accounts/fireworks/models/glm-5p3-flash",
]);
export type AllowedModel = z.infer<typeof allowedModelSchema>;

/** The same as the default in the Prisma schema. */
export const DEFAULT_MODEL: AllowedModel =
  "accounts/fireworks/models/kimi-k3p1-pro";

/** What runs for a stored choice. Fireworks retires models, and those would only fail. */
export function getUsedModel(stored: string): AllowedModel {
  return allowedModelSchema.catch(DEFAULT_MODEL).parse(stored);
}
