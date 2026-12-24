import { z } from "zod";

export const decideApprovalInput = z.object({
  id: z.string().min(1),
  decision: z.enum(["approve", "deny"]),
});

export type DecideApprovalInput = z.infer<typeof decideApprovalInput>;
