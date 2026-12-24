import { z } from "zod";

export const disconnectInput = z.object({
  toolkit: z.string().regex(/^[a-z0-9_-]{1,60}$/),
});
export type DisconnectInput = z.infer<typeof disconnectInput>;

export const disconnectOutput = z.object({ success: z.literal(true) });
