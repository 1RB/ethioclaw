import { env } from "~/env";
import type { AiUsageRow } from "./ai-usage.schema";

/** Whose limit it is: this user's own, or the one for everyone together. */
export type AiLimit = "user" | "total";

const MICROS_PER_DOLLAR = 1_000_000;
const USER_LIMIT = env.AI_DAILY_LIMIT_PER_USER_USD * MICROS_PER_DOLLAR;
const TOTAL_LIMIT = env.AI_DAILY_LIMIT_TOTAL_USD * MICROS_PER_DOLLAR;

/** Which limit this much use has reached. Null if there is room. */
export function getReachedLimit({
  userMicros,
  totalMicros,
}: AiUsageRow): AiLimit | null {
  if (userMicros >= USER_LIMIT) return "user";
  return totalMicros >= TOTAL_LIMIT ? "total" : null;
}

/** 0 to 100, and 100 only once the limit is reached. */
export function getUsedPercent({ userMicros }: AiUsageRow): number {
  if (userMicros === 0) return 0;
  if (userMicros >= USER_LIMIT) return 100;
  return Math.min(99, Math.max(1, Math.round((userMicros / USER_LIMIT) * 100)));
}
