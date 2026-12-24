import type { ConnectToolkit } from "./connect-app";

interface StarterContent {
  /** On the button. */
  label: string;
  /** What is sent. */
  text: string;
  /** Answered with a card to connect this app instead of by the model. */
  needsApp?: ConnectToolkit;
}

/** Suggestions for a first message. The key is what `?start=` may hold. */
const CONTENT = {
  "say-no": {
    label: "Help me say no to dinner tonight",
    text: "Help me say no to dinner tonight",
  },
  "catch-up": {
    label: "Connect Gmail and catch me up",
    text: "Catch me up on today's email",
    needsApp: "gmail",
  },
} as const satisfies Record<string, StarterContent>;

export type StarterKey = keyof typeof CONTENT;
export interface Starter extends StarterContent {
  key: StarterKey;
}

function isStarterKey(key: string): key is StarterKey {
  return Object.hasOwn(CONTENT, key);
}

export const STARTERS: Starter[] = Object.keys(CONTENT)
  .filter(isStarterKey)
  .map((key) => ({ key, ...CONTENT[key] }));

/** Null for anything that isn't one of ours, such as a made-up `?start=`. */
export function getStarter(key: string | null | undefined): Starter | null {
  return STARTERS.find((starter) => starter.key === key) ?? null;
}
