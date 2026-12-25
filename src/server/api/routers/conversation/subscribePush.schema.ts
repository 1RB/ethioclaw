import { z } from "zod";
import { isPushEndpoint } from "~/server/push/is-push-endpoint";

export const subscribePushInput = z.object({
  endpoint: z.string().max(2000).refine(isPushEndpoint),
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{1,200}={0,2}$/),
    auth: z.string().regex(/^[\w-]{1,100}={0,2}$/),
  }),
});
export type SubscribePushInput = z.infer<typeof subscribePushInput>;

export const subscribePushOutput = z.object({ subscribed: z.boolean() });
export type SubscribePushOutput = z.infer<typeof subscribePushOutput>;
