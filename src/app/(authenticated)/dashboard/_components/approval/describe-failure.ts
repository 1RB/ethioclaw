import { describeAction } from "~/server/api/routers/trustclaw/agent/approvals/describe-action";
import { getVerbForms } from "./describe-state";

/** What a call can be about, if its name ends with one of these. */
const THINGS = new Set([
  "comment",
  "draft",
  "email",
  "event",
  "file",
  "invite",
  "issue",
  "message",
  "note",
  "page",
  "post",
  "reminder",
  "reply",
  "task",
]);

export interface DecisionFailure {
  /** Approving it failed on the way, and may work the next time. */
  canRetry: boolean;
  /** With "unknown", the answer was lost and the request can't be read either. */
  kind: "still_open" | "unknown";
  text: string;
}

interface FailedDecision {
  slugs: string[];
  decision: "approve" | "deny";
  /** The server's own words for the refusal, or null. */
  refusal?: string | null;
  isOffline?: boolean;
}

const getDone = ({ slugs, decision }: FailedDecision) => {
  if (decision === "deny") return "skipped";
  const { done } = getVerbForms(slugs);
  return done === "Ran" ? "run" : done.toLowerCase();
};

/** The request is where it was, and can be decided again. */
export function describeStillOpen(failed: FailedDecision): DecisionFailure {
  if (failed.refusal) {
    return { kind: "still_open", text: failed.refusal, canRetry: false };
  }
  const last = describeAction(failed.slugs).split(" ").at(-1) ?? "";
  const thing = THINGS.has(last) ? last : "request";
  const start = failed.isOffline
    ? `You're offline, so this wasn't ${getDone(failed)}.`
    : `Not ${getDone(failed)}.`;
  return {
    kind: "still_open",
    text: `${start} Your ${thing} is still here.`,
    canRetry: failed.decision === "approve",
  };
}

export function describeUnknown(failed: FailedDecision): DecisionFailure {
  return {
    kind: "unknown",
    canRetry: false,
    text: `I can't tell if this was ${getDone(failed)}. I'll keep checking.`,
  };
}
