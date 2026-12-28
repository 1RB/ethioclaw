import { z } from "zod";

export const approveRequestSchema = z.object({
  approvalIds: z
    .array(z.string().min(1))
    .max(10)
    .describe(
      "The approvalId of each waiting card they agreed to, in order. Empty only to see what waits",
    ),
});

export type ApproveRequestInput = z.infer<typeof approveRequestSchema>;

/** What became of one of them. `state` says it in the app, `message` to the model. */
export const approvedRequest = z.object({
  approvalId: z.string(),
  title: z.string(),
  state: z.enum(["done", "failed", "uncertain", "not_done"]),
  message: z.string(),
  output: z.record(z.unknown()).optional(),
});
export type ApprovedRequest = z.infer<typeof approvedRequest>;

export const approveRequestOutput = z.object({
  requests: z.array(approvedRequest),
  /** What their words could be about, if none of the ids fits. */
  waiting: z
    .array(z.object({ approvalId: z.string(), title: z.string() }))
    .optional(),
});
