import { z } from "zod";
import { ownKeyState } from "./ai-limit/ai-usage.schema";

export const getTodayUsageOutput = z.object({
  /** Of the user's own limit for today, 0 to 100. */
  percent: z.number().int().min(0).max(100),
  /**
   * Whose limit is reached, their own or the one for everyone together. Null while
   * there is room, or a key of their own goes on.
   */
  reached: z.enum(["user", "total"]).nullable(),
  /** How their own key stands. Null if they have none. */
  ownKey: ownKeyState.nullable(),
  /** Why their own key is in use now: a limit, or the app's own access is paused. */
  ownKeyReason: z.enum(["user", "total", "paused"]).nullable(),
  startsAgainAt: z.date(),
  /** In their timezone, such as "tomorrow at 3:00 AM". */
  startsAgain: z.string(),
  /** The day a new account gets the usual limit, such as "January 1". */
  goesUpOn: z.string().nullable(),
});
export type GetTodayUsageOutput = z.infer<typeof getTodayUsageOutput>;
