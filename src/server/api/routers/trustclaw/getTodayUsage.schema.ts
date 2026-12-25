import { z } from "zod";

export const getTodayUsageOutput = z.object({
  /** Of the user's own limit for today, 0 to 100. */
  percent: z.number().int().min(0).max(100),
  /** Whether the limit of everyone together is reached, but not their own. */
  isServiceFull: z.boolean(),
  /** In their timezone, such as "tomorrow at 3:00 AM". */
  startsAgain: z.string(),
  /** The day a new account gets the usual limit, such as "January 1". */
  goesUpOn: z.string().nullable(),
});
export type GetTodayUsageOutput = z.infer<typeof getTodayUsageOutput>;
