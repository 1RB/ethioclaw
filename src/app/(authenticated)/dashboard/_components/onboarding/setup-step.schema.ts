import { z } from "zod";
import { saveOnboardingStateInput } from "~/server/api/routers/trustclaw/saveOnboardingState.schema";

export const setupStepInput = saveOnboardingStateInput
  .pick({ name: true })
  .required()
  .extend({
    writingStyle: z.enum(["professional", "friendly", "playful", "lowercase"]),
  });

export type SetupStepInput = z.infer<typeof setupStepInput>;
