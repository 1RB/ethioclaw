import type { Approval } from "~/generated/prisma/client";
import { getApprovalState } from "../../../assistant/get-approval-state";
import { describeApp } from "../approvals/describe-app";
import { stripLegacyTitle } from "../approvals/strip-legacy-title";

export type RequestApproval = Pick<
  Approval,
  | "id"
  | "title"
  | "slugs"
  | "status"
  | "error"
  | "resultNote"
  | "expiresAt"
  | "decidedAt"
>;

/** Where a request stands now, for the model. */
export function describeRequestState(approval: RequestApproval): {
  title: string;
  status: string;
} {
  const title = stripLegacyTitle(approval.title, approval.slugs);
  const app = describeApp(approval.slugs).name;
  const note = approval.resultNote ? ` (${approval.resultNote})` : "";
  switch (getApprovalState(approval)) {
    case "pending":
      return {
        title,
        status:
          "NOT done. It is waiting for their yes. Nothing else has to wait for it.",
      };
    case "executing":
      return { title, status: "They approved it. It is running right now." };
    case "approved":
      return { title, status: `They approved it and it was done${note}.` };
    case "failed":
      return {
        title,
        status: `They approved it, but it didn't fully go through: ${approval.error ?? "it failed"}`,
      };
    case "interrupted":
      return {
        title,
        status: `They approved it, but it was cut off. It may have gone through. Check ${app} before doing it again.`,
      };
    case "denied":
      return { title, status: "NOT done. They skipped it." };
    case "withdrawn":
      return {
        title,
        status:
          "NOT done. It was withdrawn because they changed their message.",
      };
    case "replaced":
      return {
        title,
        status: "NOT done. A corrected request took its place.",
      };
    case "expired":
      return { title, status: "NOT done. It expired before they decided." };
  }
}
