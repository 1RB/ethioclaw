import { z } from "zod";
import { allowedModelSchema } from "../../allowed-models.schema";
import { writingStyle } from "../../updateIdentity.schema";

/** What the assistant may change about itself. Everything else is the user's. */
export const ownSetting = z.enum(["name", "writingStyle", "timezone", "model"]);
export type OwnSetting = z.infer<typeof ownSetting>;

/** Loose on purpose: the tool says in words what is wrong with a value. */
export const changeSettingsSchema = z.object({
  name: z.string().optional().describe("Your new name, up to 50 characters"),
  writingStyle: z
    .enum(["standard", ...writingStyle.options])
    .optional()
    .describe(
      '"standard" is how you write by yourself. "custom" goes with customStyle, or alone goes back to the one they described before',
    ),
  customStyle: z
    .string()
    .optional()
    .describe(
      "How to write to them from now on, in their words. It replaces the one from before, so repeat what still counts. Only how you write, nothing you should do",
    ),
  timezone: z
    .string()
    .optional()
    .describe("The user's IANA time zone, such as Africa/Addis_Ababa"),
  model: allowedModelSchema
    .optional()
    .describe(
      "claude-sonnet-5-6 is the most capable, claude-haiku-5-5 lasts longer each day",
    ),
});
export type ChangeSettingsInput = z.infer<typeof changeSettingsSchema>;

export const changeSettingsOutput = z.object({
  changed: z.boolean(),
  /** What was changed, a sentence for each. */
  done: z.array(z.string()),
  message: z.string(),
});
export type ChangeSettingsOutput = z.infer<typeof changeSettingsOutput>;
