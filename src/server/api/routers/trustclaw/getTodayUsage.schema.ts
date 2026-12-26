import { z } from "zod";

export const getTodayUsageOutput = z.object({
  /** Of the user's own limit for today, 0 to 100. */
  percent: z.number().int().min(0).max(100),
  /** Whose limit is reached, their own or the one for everyone together. */
  reached: z.enum(["user", "total"]).nullable(),
  startsAgainAt: z.date(),
  /** In their timezone, such as "tomorrow at 3:00 AM". */
  startsAgain: z.string(),
  /** The day a new account gets the usual limit, such as "January 1". */
  goesUpOn: z.string().nullable(),
});
export type GetTodayUsageOutput = z.infer<typeof getTodayUsageOutput>;
