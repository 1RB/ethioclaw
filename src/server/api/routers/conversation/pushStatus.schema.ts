import { z } from "zod";

export const pushStatusOutput = z.object({
  /** The VAPID key for subscribing. Null while push isn't set up on this server. */
  publicKey: z.string().nullable(),
  hasTelegram: z.boolean(),
});
export type PushStatusOutput = z.infer<typeof pushStatusOutput>;
