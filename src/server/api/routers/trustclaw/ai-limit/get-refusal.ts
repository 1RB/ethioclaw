import type { OwnKeyProblem } from "./ai-usage.schema";

/** No key, or one that isn't accepted. */
const REFUSED_STATUS = [401, 403];
const UNPAID_STATUS = 402;
/** Used-up credits and spending limits come as an ordinary bad request or as too many. */
const UNPAID_IN_TEXT_STATUS = [400, 429];
const UNPAID_TEXT =
  /credit balance is too low|API usage limits|enforced_spend_limit_reached/i;

/**
 * Why the provider answers nothing with this key until its owner does something
 * about it. Null for an error that can pass by itself or is about one request.
 */
export function getRefusal(status: number, text: string): OwnKeyProblem | null {
  if (REFUSED_STATUS.includes(status)) return "refused";
  const isUnpaid =
    status === UNPAID_STATUS ||
    (UNPAID_IN_TEXT_STATUS.includes(status) && UNPAID_TEXT.test(text));
  return isUnpaid ? "no_credit" : null;
}
