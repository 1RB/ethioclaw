import { z } from "zod";

/** What Workers AI answers for one text. */
export const workersAiOutput = z.object({
  result: z.object({
    data: z.array(z.array(z.number()).length(1024)).length(1),
  }),
});
