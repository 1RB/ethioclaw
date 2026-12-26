import { z } from "zod";
import { typedSecret } from "~/server/browser/browser-call.schema";

/** Changes one text the call would send. Anything else in it stays as it was. */
export const approvalEdit = z.object({
  /** Which call of a batch, from 0. Also 0 for a call that isn't a batch. */
  call: z.number().int().min(0).max(99),
  /** Path to an existing string argument, such as ["body"] or ["attendees", "0"]. */
  key: z.array(z.string().min(1).max(200)).min(1).max(10),
  value: z.string().max(100_000),
});
export type ApprovalEdit = z.infer<typeof approvalEdit>;

export const decideApprovalInput = z.object({
  id: z.string().min(1),
  decision: z.enum(["approve", "deny"]),
  /** `inputHash` of the request as it was shown. */
  expectedHash: z.string().min(1),
  edits: z.array(approvalEdit).max(100).optional(),
  /** For the private fields of a form in the browser. Never stored with it. */
  secrets: z.array(typedSecret).max(40).optional(),
  /** Keep the password for that site. */
  shouldRemember: z.boolean().optional(),
});

export type DecideApprovalInput = z.infer<typeof decideApprovalInput>;
