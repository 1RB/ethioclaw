import { z } from "zod";
import { approvalState } from "../assistant/approval-state.schema";
import { appRef } from "../trustclaw/agent/approvals/describe-app";

/** An approval as the thread needs it. `assistant.getApproval` has the rest. */
export const cardState = z.object({
  id: z.string(),
  title: z.string(),
  app: appRef,
  /** The reply that shows it. Null for requests from before this was recorded. */
  messageId: z.string().nullable(),
  status: approvalState,
});
export type CardState = z.infer<typeof cardState>;
