import { env } from "~/env";
import type { AiUsageRow } from "./ai-usage.schema";
import { getLimitRise } from "./new-account";

/**
 * Whose limit it is: this user's own, or the one for everyone together. "paused"
 * is when the provider answers nobody, such as once the credits are used up.
 */
export type AiLimit = "user" | "total" | "paused";
/** Those that are known from the counts alone. */
export type DailyLimit = Exclude<AiLimit, "paused">;

const MICROS_PER_DOLLAR = 1_000_000;
const USER_LIMIT = env.AI_DAILY_LIMIT_PER_USER_USD * MICROS_PER_DOLLAR;
const NEW_USER_LIMIT = env.AI_DAILY_LIMIT_NEW_USER_USD * MICROS_PER_DOLLAR;
const TOTAL_LIMIT = env.AI_DAILY_LIMIT_TOTAL_USD * MICROS_PER_DOLLAR;

function getUserLimit({ createdAt }: AiUsageRow): number {
  return createdAt && getLimitRise(createdAt) ? NEW_USER_LIMIT : USER_LIMIT;
}

/** Which limit this much use has reached. Null if there is room. */
export function getReachedLimit(usage: AiUsageRow): DailyLimit | null {
  if (usage.userMicros >= getUserLimit(usage)) return "user";
  return usage.totalMicros >= TOTAL_LIMIT ? "total" : null;
}

/** 0 to 100, and 100 only once the limit is reached. */
export function getUsedPercent(usage: AiUsageRow): number {
  const { userMicros } = usage;
  const limit = getUserLimit(usage);
  if (userMicros === 0) return 0;
  if (userMicros >= limit) return 100;
  return Math.min(99, Math.max(1, Math.round((userMicros / limit) * 100)));
}
