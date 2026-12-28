import { describeAction } from "./describe-action";
import { describeTarget } from "./describe-target";
import { getCallArguments } from "./get-call-arguments";
import { getCallResults } from "./get-call-results";

const PAST: Record<string, string> = {
  Send: "Sent",
  Create: "Created",
  Add: "Added",
  Update: "Updated",
  Delete: "Deleted",
  Remove: "Removed",
};
const MAX_CHARS = 500;

export interface CallOutcome {
  /** Null if all of it went through. */
  error: string | null;
  /** Who or what it went to. "2 of 3" for a batch that went through in part. */
  resultNote: string | null;
  /** One line per call of a batch, for the model. */
  lines: string[];
}

/** What became of an approved request, for its card and for the model. */
export function describeOutcome(
  slugs: string[],
  input: Record<string, unknown>,
  output: Record<string, unknown>,
): CallOutcome {
  const args = getCallArguments(input);
  const { failure, calls } = getCallResults(output);
  const named = calls.map((reason, index) => ({
    name:
      describeTarget(args[index] ?? {}) ??
      `${describeAction([slugs[index] ?? ""])} ${index + 1}`,
    reason,
  }));
  const failed = named.filter(({ reason }) => reason !== null);
  const passed = named.length - failed.length;
  const lines =
    named.length > 1
      ? named.map(({ name, reason }) =>
          reason ? `${name}: failed. ${reason}` : `${name}: done`,
        )
      : [];

  if (failed.length > 0 && passed > 0) {
    const verb = PAST[describeAction(slugs).split(" ")[0] ?? ""] ?? "Did";
    const reasons = failed.map(({ name, reason }) => `${name}: ${reason}`);
    return {
      error: `${verb} ${passed} of ${named.length}. ${reasons.join(". ")}`.slice(
        0,
        MAX_CHARS,
      ),
      resultNote: `${passed} of ${named.length}`,
      lines,
    };
  }

  const error = failed[0]?.reason ?? failure;
  const targets = [...new Set(args.flatMap((call) => describeTarget(call) ?? []))];
  return {
    error: error?.slice(0, MAX_CHARS) ?? null,
    resultNote:
      targets.length > 2
        ? `${targets[0]} and ${targets.length - 1} others`
        : targets.join(" and ") || null,
    lines,
  };
}
