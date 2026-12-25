import { z } from "zod";
import { briefSections } from "../trustclaw/agent/tools/brief-publish.schema";

export const getOverviewOutput = z.object({
  userName: z.string(),
  timezone: z.string(),
  assistantName: z.string(),
  brief: z
    .object({
      id: z.string(),
      headline: z.string(),
      sections: briefSections,
      createdAt: z.date(),
    })
    .nullable(),
  suggestions: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      detail: z.string().nullable(),
      actionLabel: z.string(),
      prompt: z.string(),
      createdAt: z.date(),
    }),
  ),
  nextJob: z
    .object({
      prompt: z.string(),
      nextRunAt: z.date().nullable(),
      kind: z.string(),
    })
    .nullable(),
  briefScheduled: z.boolean(),
});

export type GetOverviewOutput = z.infer<typeof getOverviewOutput>;
