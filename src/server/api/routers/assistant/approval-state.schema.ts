import { z } from "zod";

/**
 * The stored statuses plus two that nothing writes down: "expired", and
 * "interrupted" for an approved call whose run was cut off.
 */
export const approvalState = z.enum([
  "pending",
  "executing",
  "approved",
  "denied",
  "failed",
  "withdrawn",
  "replaced",
  "expired",
  "interrupted",
]);

export type ApprovalState = z.infer<typeof approvalState>;
