import { z } from "zod";

export const getActivityInput = z.object({
  /** From `nextCursor`. */
  cursor: z.string().max(200).optional(),
  limit: z.number().min(1).max(100).default(40),
});

export type GetActivityInput = z.infer<typeof getActivityInput>;

export const activityToolPart = z.object({
  type: z.literal("dynamic-tool"),
  toolCallId: z.string(),
  toolName: z.string(),
  state: z.string(),
  input: z.record(z.unknown()).catch({}),
  output: z.record(z.unknown()).catch({}),
});
