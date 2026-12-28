import { z } from "zod";

export const agreement = z.object({
  agreed: z
    .array(
      z.object({
        card: z.string().describe('The card\'s name, such as "card 1"'),
        message: z
          .number()
          .int()
          .describe("The number of the message that agrees to it"),
      }),
    )
    .describe("Only cards they clearly agreed to. Empty if none"),
});
