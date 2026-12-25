import { APICallError } from "ai";

/** No key, a key that isn't accepted, or a bill that isn't paid. */
const PAUSED_STATUS = [401, 402, 403];
/** Used-up credits and a spending limit come as an ordinary bad request. */
const PAUSED_MESSAGE = /credit balance is too low|API usage limits/i;

/**
 * Whether the provider answers nobody until the owner does something about it, so
 * that trying again is of no use.
 */
export function isServicePaused(error: unknown): boolean {
  return (
    APICallError.isInstance(error) &&
    (PAUSED_STATUS.includes(error.statusCode ?? 0) ||
      PAUSED_MESSAGE.test(`${error.message} ${error.responseBody ?? ""}`))
  );
}
