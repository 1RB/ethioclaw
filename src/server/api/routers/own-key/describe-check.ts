import type { KeyCheck } from "~/server/own-key/check-key";

/** Why a key isn't taken, and what to do about it. */
export const CHECK_TEXTS: Record<Exclude<KeyCheck, "works">, string> = {
  refused:
    "Claude didn't accept this key. Copy it again, or create a new one in the Claude Console.",
  no_credit:
    "This key works, but its account has no credit left or reached its spending limit. Sort that out in the Claude Console, then try again.",
  no_access:
    "This key can't be used here. Create one for a single workspace that can use Claude Sonnet and Claude Haiku.",
  no_answer: "Claude didn't answer, so the key wasn't checked. Try again.",
};
