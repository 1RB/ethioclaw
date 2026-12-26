import { z } from "zod";

export const listChangesOutput = z.array(
  z.object({
    /** The call, so it is the same one after another load. */
    id: z.string(),
    /** Ready to show, such as "Email sent to sara@example.com". */
    text: z.string(),
    state: z.enum(["done", "failed", "uncertain"]),
    messageId: z.string(),
    at: z.date(),
  }),
);

export type ListChangesOutput = z.infer<typeof listChangesOutput>;
