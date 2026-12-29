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

const PARTIAL = /^\d+ of \d+$/;

export interface StateText {
  kind: "working" | "done" | "stopped" | "problem";
  text: string;
  /** When it was decided, where that says something. */
  time: string | null;
}

/** One line for what became of a request. */
export function describeState(
  { status, error, slugs, app, resultNote }: Approval,
  decidedTime: string | null,
): StateText | null {
  const verb = VERBS[describeAction(slugs).split(" ")[0] ?? ""] ?? OTHER;

  if (error === INTERRUPTED_MESSAGE) {
    const was =
      verb === OTHER
        ? "this went through"
        : `this was ${verb.done === "Ran" ? "run" : verb.done.toLowerCase()}`;
    return {
      kind: "problem",
      text: `I can't tell if ${was}. Check ${app.name} before trying again.`,
      time: null,
    };
  }

  switch (status) {
    case "pending":
      return null;
    case "executing":
      return { kind: "working", text: `${verb.doing}…`, time: null };
    case "approved": {
      const target = resultNote
        ? verb.done === "Sent"
          ? ` to ${resultNote}`
          : `: ${resultNote}`
        : "";
      return { kind: "done", text: `${verb.done}${target}`, time: decidedTime };
    }
    case "failed":
      if (error && resultNote && PARTIAL.test(resultNote)) {
        return { kind: "problem", text: error, time: null };
      }
      return {
        kind: "problem",
        text: `Didn't ${verb.base}${error ? `: ${error}` : ""}`,
        time: null,
      };
    case "denied":
      return { kind: "stopped", text: "Skipped", time: decidedTime };
    case "withdrawn":
      return {
        kind: "stopped",
        text: "Withdrawn, you changed your message",
        time: null,
      };
    case "replaced":
      return { kind: "stopped", text: "Replaced", time: null };
    case "expired":
      return { kind: "stopped", text: "Expired", time: null };
  }
}
