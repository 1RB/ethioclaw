import Redis from "ioredis";
import { z } from "zod";
import { env } from "~/env";

// ─── Redis Client ────────────────────────────────────────────────────────────

const globalForRedis = globalThis as typeof globalThis & {
  redis: Redis | undefined;
  redisSubscriber: Redis | undefined;
  redisPublisher: Redis | undefined;
};

export function isRedisConfigured(): boolean {
  return !!env.REDIS_URL;
}

function createRedis(): Redis {
  if (!env.REDIS_URL) {
    throw new Error("Redis not configured");
  }
  const r = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 3 });
  // ioredis crashes the process on unhandled error events. Surface them in
  // logs instead so connection issues are still visible.
  r.on("error", (err) => {
    console.error("[redis] connection error:", err);
  });
  return r;
}

export function getRedis(): Redis | null {
  if (!env.REDIS_URL) return null;
  globalForRedis.redis ??= createRedis();
  return globalForRedis.redis;
}

/** Dedicated subscriber connection for pub/sub (enters subscriber mode). */
export function getRedisSubscriber(): Redis | null {
  if (!env.REDIS_URL) return null;
  if (!globalForRedis.redisSubscriber) {
    globalForRedis.redisSubscriber = createRedis();
    // Every run in progress adds a listener.
    globalForRedis.redisSubscriber.setMaxListeners(0);
  }
  return globalForRedis.redisSubscriber;
}

/** Dedicated publisher connection for pub/sub. */
export function getRedisPublisher(): Redis | null {
  if (!env.REDIS_URL) return null;
  globalForRedis.redisPublisher ??= createRedis();
  return globalForRedis.redisPublisher;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const STREAMING_KEY_TTL = 600; // 10 minutes

// ─── Streaming Message Tracker ──────────────────────────────────────────────

const streamingRun = z.object({
  streamId: z.string(),
  /** The message row the reply is saved to. */
  messageId: z.string(),
});
export type StreamingRun = z.infer<typeof streamingRun>;

export async function setStreamingMessage(
  instanceId: string,
  run: StreamingRun,
): Promise<void> {
  const r = getRedis();
  if (!r) return;
  await r.set(
    `streaming:${instanceId}`,
    JSON.stringify(run),
    "EX",
    STREAMING_KEY_TTL,
  );
}

export async function getStreamingMessage(
  instanceId: string,
): Promise<StreamingRun | null> {
  const r = getRedis();
  if (!r) return null;
  const value = await r.get(`streaming:${instanceId}`);
  if (!value) return null;
  try {
    return streamingRun.safeParse(JSON.parse(value)).data ?? null;
  } catch {
    return null;
  }
}

/** Clears the run only while it is still the current one, not its successor. */
export async function clearStreamingMessage(
  instanceId: string,
  run: StreamingRun,
): Promise<void> {
  const r = getRedis();
  if (!r) return;
  await r.eval(
    `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) end return 0`,
    1,
    `streaming:${instanceId}`,
    JSON.stringify(run),
  );
}

// ─── Stop Requests ──────────────────────────────────────────────────────────

const getStopKey = (streamId: string) => `stop:${streamId}`;

/** Returns false when Redis isn't configured. The caller checks ownership. */
export async function requestStop(streamId: string): Promise<boolean> {
  const r = getRedis();
  if (!r) return false;
  const key = getStopKey(streamId);
  // The flag is written first, for a run that hasn't subscribed yet.
  await r.set(key, "1", "EX", STREAMING_KEY_TTL);
  await r.publish(key, "1");
  return true;
}

/** Calls `onStop` when the run is asked to stop. Returns an unsubscribe. */
export async function subscribeToStop(
  streamId: string,
  onStop: () => void,
): Promise<() => Promise<void>> {
  const r = getRedis();
  const subscriber = getRedisSubscriber();
  if (!r || !subscriber) return async () => undefined;

  const key = getStopKey(streamId);
  const handleMessage = (channel: string) => {
    if (channel === key) onStop();
  };
  await subscriber.subscribe(key);
  subscriber.on("message", handleMessage);
  if (await r.exists(key)) onStop();

  return async () => {
    subscriber.off("message", handleMessage);
    await subscriber.unsubscribe(key);
  };
}
