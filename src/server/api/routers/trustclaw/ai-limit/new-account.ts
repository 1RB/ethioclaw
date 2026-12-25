import moment from "moment";
import { env } from "~/env";

/** How long an account has the smaller limit for new ones. */
const NEW_ACCOUNT_DAYS = 7;

/** When an account from `createdAt` gets the usual limit. Null if it has it already. */
export function getLimitRise(createdAt: Date): Date | null {
  if (env.AI_DAILY_LIMIT_NEW_USER_USD >= env.AI_DAILY_LIMIT_PER_USER_USD) {
    return null;
  }
  const rise = moment.utc(createdAt).add(NEW_ACCOUNT_DAYS, "days");
  return rise.isAfter(moment.utc()) ? rise.toDate() : null;
}
