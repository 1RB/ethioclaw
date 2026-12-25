import { z } from "zod";

/** The database gives these as bigint. */
const micros = z.coerce.number().int().nonnegative();

export const aiUsageRow = z.object({
  /** When the account was made. Null if it was deleted meanwhile. */
  createdAt: z.coerce.date().nullable(),
  userMicros: micros,
  totalMicros: micros,
});
export type AiUsageRow = z.infer<typeof aiUsageRow>;
