import { z } from "zod";
import { connectToolkit } from "~/lib/connect-app";

export const finishConnectInput = z.object({
  /** The reply that holds the card. */
  replyId: z.string().min(1),
  toolkit: connectToolkit,
});
export type FinishConnectInput = z.infer<typeof finishConnectInput>;

export const finishConnectOutput = z.object({
  /**
   * - "continuing": connected, and their request goes on. Call `kick`.
   * - "connected": connected, and nothing starts by itself
   * - "not_connected"
   */
  status: z.enum(["continuing", "connected", "not_connected"]),
});
export type FinishConnectOutput = z.infer<typeof finishConnectOutput>;
