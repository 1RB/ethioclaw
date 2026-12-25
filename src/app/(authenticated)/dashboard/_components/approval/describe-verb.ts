import { describeAction } from "~/server/api/routers/trustclaw/agent/approvals/describe-action";

/** What the main button says. It names what a tap does, never just "OK". */
export function describeVerb(slugs: string[], callCount: number): string {
  if (callCount > 1) return callCount === 2 ? "Do both" : `Do all ${callCount}`;
  const action = describeAction(slugs);
  return action === "Use an app" || action.length > 28 ? "Approve" : action;
}
