import { z } from "zod";

export const getLimitsOutput = z.object({
  /** Of one file. */
  maxBytes: z.number(),
  maxPerMessage: z.number(),
});
