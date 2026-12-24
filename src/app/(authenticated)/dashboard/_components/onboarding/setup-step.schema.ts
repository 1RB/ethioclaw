import { z } from "zod";
import { allowedModelSchema } from "~/server/api/routers/trustclaw/createInstance.schema";
import { saveOnboardingStateInput } from "~/server/api/routers/trustclaw/saveOnboardingState.schema";

export const setupStepInput = saveOnboardingStateInput
  .pick({ name: true })
  .required()
  .extend({
    writingStyle: z.enum(["professional", "friendly", "playful", "lowercase"]),
    anthropicModel: allowedModelSchema,
  });

export type SetupStepInput = z.infer<typeof setupStepInput>;
