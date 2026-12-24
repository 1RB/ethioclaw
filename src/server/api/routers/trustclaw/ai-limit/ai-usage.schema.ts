import { z } from "zod";

/** The database gives these as bigint. */
const micros = z.coerce.number().int().nonnegative();

export const aiUsageRow = z.object({
  userMicros: micros,
  totalMicros: micros,
});
export type AiUsageRow = z.infer<typeof aiUsageRow>;
