import {
  describedFill,
  type TypedSecret,
} from "~/server/browser/browser-call.schema";
import { noteSignIn } from "~/server/saved-logins/note-sign-in";
import { keepMadePassword } from "~/server/saved-logins/keep-made-password";
import type { DecidedRequest } from "./decide-request";
import { runHeldCall, type HeldCallRun } from "./run-held-call";
import { settleApproval } from "./settle-approval";

interface RunDecidedParams {
  instanceId: string;
  /** Approved with `decideRequest`. */
  decided: DecidedRequest;
  /** Every private value the form needs. */
  secrets?: TypedSecret[];
  /** Those of them that the user typed just now. */
  typed?: TypedSecret[];
  shouldRemember?: boolean;
  /** The running reply that goes on with it, if they approved it by typing. */
  continuedBy?: string;
}

const NOT_SAVED: HeldCallRun = {
  output: {
    successful: false,
    error: "The new password couldn't be saved, so nothing was done.",
  },
  isUncertain: false,
};

/** Runs what was approved, once, and records what became of it. */
export async function runDecided({
  instanceId,
  decided,
  secrets = [],
  typed = [],
  shouldRemember = false,
  continuedBy,
}: RunDecidedParams) {
  const form = describedFill.safeParse(decided.input);
  const canRun =
    !form.success ||
    (await keepMadePassword(instanceId, form.data, secrets).then(
      () => true,
      (error) => {
        console.error("[browser] keeping a new password failed:", error);
        return false;
      },
    ));
  const run = canRun ? await runHeldCall({ ...decided, secrets }) : NOT_SAVED;
  const output = form.success
    ? await noteSignIn(instanceId, {
        form: form.data,
        typed,
        shouldRemember,
        output: run.output,
      })
    : run.output;
  const settled = await settleApproval({
    instanceId,
    approval: decided,
    run: { ...run, output },
    changes: decided.changes,
    continuedBy,
  });
  return { ...settled, output, isUncertain: run.isUncertain };
}
