import type Redis from "ioredis";
import { z } from "zod";
import { getRedis } from "./clients/redis";
import { withTimeout } from "./with-timeout";

const rateLimitValueSchema = z.object({
  count: z.coerce.number(),
  lastRequest: z.coerce.number(),
});
type RateLimitValue = z.infer<typeof rateLimitValueSchema>;

const LIMIT_MS = 1000;
const PAUSE_MS = 30_000;
const MAX_LOCAL = 5000;
/** For while Redis is out of reach, or nobody could sign in. */
const local = new Map<string, RateLimitValue>();
let pausedUntil = 0;

/** Null if Redis doesn't answer. It keeps trying for longer than anyone waits. */
async function askRedis<T>(
  ask: (redis: Redis) => Promise<T>,
): Promise<{ answer: T } | null> {
  const redis = getRedis();
  if (!redis || Date.now() < pausedUntil) return null;
  try {
    return { answer: await withTimeout(ask(redis), LIMIT_MS, "No answer") };
  } catch {
    pausedUntil = Date.now() + PAUSE_MS;
    return null;
  }
}

/** Where Better Auth counts requests, so that every process knows the count. */
export const rateLimitStorage = {
  get: async (key: string) => {
    const stored = await askRedis((redis) => redis.get(key));
    const value = !stored
      ? local.get(key)
      : stored.answer
        ? rateLimitValueSchema.parse(JSON.parse(stored.answer))
        : null;
    return { key, count: 0, lastRequest: 0, ...value };
  },
  set: async (key: string, { count, lastRequest }: RateLimitValue) => {
    const value = { count, lastRequest };
    const stored = await askRedis((redis) =>
      redis.set(key, JSON.stringify(value), "EX", 60),
    );
    if (stored) return;
    if (local.size >= MAX_LOCAL) local.clear();
    local.set(key, value);
  },
};
