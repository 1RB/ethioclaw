import type { SetupStepInput } from "./setup-step.schema";

export type Step = "setup" | "apps" | "telegram";

export const DEFAULT_NAME = "EthioClaw";

export const TONES = [
  {
    value: "professional",
    label: "Professional",
    example: "Your 3 pm is now on Thursday. Should I tell Priya?",
  },
  {
    value: "friendly",
    label: "Friendly",
    example:
      "All set, your 3 pm is on Thursday now. Want me to let Priya know?",
  },
  {
    value: "playful",
    label: "Playful",
    example: "Your 3 pm has escaped to Thursday. Shall I break it to Priya?",
  },
  {
    value: "lowercase",
    label: "Casual, no capitals",
    example: "moved your 3 pm to thursday. want me to tell priya?",
  },
] as const satisfies readonly {
  value: SetupStepInput["writingStyle"];
  label: string;
  example: string;
}[];

/** Changing it is in Settings, under Advanced. */
export const DEFAULT_MODEL = "accounts/fireworks/models/kimi-k2p6";

export const APP_DESCRIPTIONS: Record<string, string> = {
  gmail: "Read, draft and send email",
  github: "Follow repositories and issues",
  slack: "Read and send messages",
};
