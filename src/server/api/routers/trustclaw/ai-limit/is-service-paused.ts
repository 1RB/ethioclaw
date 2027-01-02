import { APICallError } from "ai";
import type { OwnKeyProblem } from "./ai-usage.schema";
import { KEY_REMOVED_STATUS } from "~/server/own-key/claude-url";
import { getRefusal } from "./get-refusal";

export type KeyProblem = OwnKeyProblem | "removed";

/** What a failed call says about the key it was made with. Null if nothing. */
export function getKeyProblem(error: unknown): KeyProblem | null {
  if (!APICallError.isInstance(error)) return null;
  const { statusCode = 0, message, responseBody = "" } = error;
  return statusCode === KEY_REMOVED_STATUS
    ? "removed"
    : getRefusal(statusCode, `${message} ${responseBody}`);
}

/**
 * Whether the provider answers nobody until the owner does something about it, so
 * that trying again is of no use.
 */
export function isServicePaused(error: unknown): boolean {
  return getKeyProblem(error) !== null;
}
