import { z } from "zod";

export const unsubscribePushInput = z.object({ endpoint: z.string().max(2000) });
export type UnsubscribePushInput = z.infer<typeof unsubscribePushInput>;

export const unsubscribePushOutput = z.object({ subscribed: z.boolean() });
export type UnsubscribePushOutput = z.infer<typeof unsubscribePushOutput>;
