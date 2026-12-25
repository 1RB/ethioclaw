import { z } from "zod";

export const disconnectAllOutput = z.object({
  /** Names of apps. Null if nobody knows, because Composio didn't answer. */
  stillConnected: z.array(z.string()).nullable(),
});
export type DisconnectAllOutput = z.infer<typeof disconnectAllOutput>;
