import type { RouterOutputs } from "~/clients/trpc";
import { INTERRUPTED_MESSAGE } from "~/server/api/routers/assistant/get-approval-state";
import { describeAction } from "~/server/api/routers/trustclaw/agent/approvals/describe-action";

type Approval = RouterOutputs["assistant"]["getApproval"];

interface VerbForms {
  doing: string;
  done: string;
  base: string;
}

const VERBS: Record<string, VerbForms> = {
  Send: { doing: "Sending", done: "Sent", base: "send" },
  Reply: { doing: "Replying", done: "Replied", base: "reply" },
  Create: { doing: "Creating", done: "Created", base: "create" },
  Add: { doing: "Adding", done: "Added", base: "add" },
  Update: { doing: "Updating", done: "Updated", base: "update" },
  Delete: { doing: "Deleting", done: "Deleted", base: "delete" },
  Remove: { doing: "Removing", done: "Removed", base: "remove" },
  Run: { doing: "Running", done: "Ran", base: "run" },
};
const OTHER: VerbForms = { doing: "Working", done: "Done", base: "go through" };

export const getVerbForms = (slugs: string[]): VerbForms =>
  VERBS[describeAction(slugs).split(" ")[0] ?? ""] ?? OTHER;

const PARTIAL = /^\d+ of \d+$/;

export interface StateText {
  kind: "working" | "done" | "stopped" | "problem";
  text: string;
}

/** One line for what became of a request. `time` is when it was decided. */
export function describeState(
  { status, error, slugs, app, resultNote }: Approval,
  time: string | null,
): StateText | null {
  const verb = getVerbForms(slugs);
  const at = time ? `, ${time}` : "";

  if (error === INTERRUPTED_MESSAGE) {
    const was =
      verb === OTHER
        ? "this went through"
        : `this was ${verb.done === "Ran" ? "run" : verb.done.toLowerCase()}`;
    return {
      kind: "problem",
      text: `I can't tell if ${was}. Check ${app.name} before trying again.`,
    };
  }

  switch (status) {
    case "pending":
      return null;
    case "executing":
      return { kind: "working", text: `${verb.doing}…` };
    case "approved": {
      const target = resultNote
        ? verb.done === "Sent"
          ? ` to ${resultNote}`
          : `: ${resultNote}`
        : "";
      return { kind: "done", text: `${verb.done}${target}${at}` };
    }
    case "failed":
      if (error && resultNote && PARTIAL.test(resultNote)) {
        return { kind: "problem", text: error };
      }
      return {
        kind: "problem",
        text: `Didn't ${verb.base}${error ? `: ${error}` : ""}`,
      };
    case "denied":
      return { kind: "stopped", text: `Skipped${at}` };
    case "withdrawn":
      return { kind: "stopped", text: "Withdrawn, you changed your message" };
    case "replaced":
      return { kind: "stopped", text: "Replaced" };
    case "expired":
      return { kind: "stopped", text: "Expired" };
  }
}
