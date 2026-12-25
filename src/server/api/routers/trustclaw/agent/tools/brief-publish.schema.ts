import { z } from "zod";

export const briefSections = z
  .array(
    z.object({
      title: z.string().min(1).max(60),
      items: z.array(z.string().min(1).max(400)).min(1).max(8),
    }),
  )
  .min(1)
  .max(6);

export const briefPublishSchema = z.object({
  headline: z
    .string()
    .min(1)
    .max(200)
    .describe("The single most important thing about today, one sentence"),
  sections: briefSections,
});

export type BriefPublishInput = z.infer<typeof briefPublishSchema>;
