import type { RouterOutputs } from "~/clients/trpc";
import { setupStepInput, type SetupStepInput } from "./setup-step.schema";

export type SavedOnboardingState =
  RouterOutputs["trustclaw"]["getInstance"]["onboardingState"];

/**
 * Whatever step an unfinished setup was saved on, including steps that no longer
 * exist, it resumes on the first screen with the saved answers filled in.
 */
export function getSetupDefaults(saved: SavedOnboardingState): SetupStepInput {
  const { writingStyle } = setupStepInput.shape;

  return {
    name: saved?.name ?? "",
    writingStyle: writingStyle.catch("professional").parse(saved?.writingStyle),
  };
}
