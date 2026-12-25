import { z } from "zod";
import type { CallUsage } from "./call-cost";

const tokens = z.number().nullish();

const messageStart = z.object({
  type: z.literal("message_start"),
  message: z.object({
    usage: z.object({
      input_tokens: z.number(),
      cache_read_input_tokens: tokens,
      cache_creation_input_tokens: tokens,
    }),
  }),
});

/**
 * What the Claude API says about the prompt before it answers. It is all that is
 * known of a call that is cut off later. Null for any other event.
 */
export function getStartedUsage(event: unknown): CallUsage | null {
  const parsed = messageStart.safeParse(event);
  if (!parsed.success) return null;
  const { usage } = parsed.data.message;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  return {
    inputTokens: {
      total: usage.input_tokens + cacheRead + cacheWrite,
      noCache: usage.input_tokens,
      cacheRead,
      cacheWrite,
    },
    outputTokens: { total: undefined, text: undefined, reasoning: undefined },
  };
}
