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
/** So much of a limit, with what is above it kept for extras. */
const EXTRAS_SHARE = 1.25;

function getUserLimit({ createdAt }: AiUsageRow): number {
  return createdAt && getLimitRise(createdAt) ? NEW_USER_LIMIT : USER_LIMIT;
}

/** Which limit this much use has reached. Null if there is room. */
export function getFullLimit(usage: AiUsageRow): DailyLimit | null {
  if (usage.userMicros >= getUserLimit(usage)) return "user";
  return usage.totalMicros >= TOTAL_LIMIT ? "total" : null;
}

/** The limit that ends their day. Null if there is room, or a key of their own. */
export function getReachedLimit(usage: AiUsageRow): DailyLimit | null {
  return usage.ownKey === "works" ? null : getFullLimit(usage);
}

/**
 * Why their own key is in use now. Null if it isn't. That the provider refuses the
 * app is only known from calls that went to their key although there was room.
 */
export function getOwnKeyReason(usage: AiUsageRow): AiLimit | null {
  if (usage.ownKey !== "works") return null;
  return getFullLimit(usage) ?? (usage.isOwnKeyBusy ? "paused" : null);
}

/**
 * Whether there is room for what the app pays itself also while someone's own key is
 * in use, such as listening to a recording.
 */
export function hasRoomForExtras(usage: AiUsageRow): boolean {
  return (
    usage.userMicros < getUserLimit(usage) * EXTRAS_SHARE &&
    usage.totalMicros < TOTAL_LIMIT * EXTRAS_SHARE
  );
}

/** 0 to 100, and 100 only once the limit is reached. */
export function getUsedPercent(usage: AiUsageRow): number {
  const { userMicros } = usage;
  const limit = getUserLimit(usage);
  if (userMicros === 0) return 0;
  if (userMicros >= limit) return 100;
  return Math.min(99, Math.max(1, Math.round((userMicros / limit) * 100)));
}
