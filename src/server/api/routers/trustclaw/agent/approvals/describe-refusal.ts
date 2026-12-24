import type { ApprovalState } from "../../../assistant/approval-state.schema";

/** Why a request can't be decided any more. */
export function describeRefusal(state: ApprovalState): string {
  switch (state) {
    case "withdrawn":
      return "You changed your message, so this was withdrawn.";
    case "replaced":
      return "This was replaced by a newer request.";
    case "expired":
      return "This expired. Ask for it again.";
    case "pending":
      return "This changed since you opened it. Look at it again.";
    default:
      return "This was already decided.";
  }
}
