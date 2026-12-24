import { z } from "zod";

export const versionsInput = z.object({ id: z.string().min(1) });
export type VersionsInput = z.infer<typeof versionsInput>;

export const versionsOutput = z.array(
  z.object({
    text: z.string(),
    at: z.date(),
    /** The reply to this version, if the edit replaced it. */
    replacedReply: z.string().nullable(),
  }),
);
export type VersionsOutput = z.infer<typeof versionsOutput>;
