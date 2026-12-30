import { z } from "zod";
import { formatSchedule } from "~/app/(authenticated)/dashboard/automations/_components/format-schedule";
import { getToolFailure } from "../../../assistant/get-tool-failure";
import { approveRequestOutput } from "../tools/approve-request.schema";
import { changeSettingsOutput } from "../tools/change-settings.schema";
import { describeAppChange } from "./describe-app-change";

export interface CallOutcome {
  kind: "done" | "failed" | "uncertain";
  text: string;
}

const batchInput = z.object({
  tools: z
    .array(
      z.object({
        tool_slug: z.string().min(1),
        arguments: z.record(z.unknown()).catch({}),
      }),
    )
    .min(1),
});

const batchOutput = z.object({
  data: z.object({
    results: z.array(z.object({ response: z.record(z.unknown()) })),
  }),
});

const text = z.string().min(1);

/** What a typed yes ran, in the words of its cards. */
function describeApproved(output: Record<string, unknown> | null) {
  if (output === null) {
    const text = "What they said yes to may have gone through";
    return [{ kind: "uncertain" as const, text }];
  }
  const requests = approveRequestOutput.safeParse(output).data?.requests ?? [];
  return requests.flatMap(({ state, title, message }): CallOutcome[] =>
    state === "not_done"
      ? []
      : [
          {
            kind: state,
            text: state === "done" ? title : `${title}: ${message}`,
          },
        ],
  );
}

function describeSettings(output: Record<string, unknown> | null) {
  if (output === null) {
    const text = "Its settings may have changed";
    return [{ kind: "uncertain" as const, text }];
  }
  const done = changeSettingsOutput.safeParse(output).data?.done ?? [];
  return done.map((text) => ({ kind: "done" as const, text }));
}

function describeSchedule(
  input: Record<string, unknown>,
  isDone: boolean,
): string {
  if (input.action === "delete") {
    return isDone
      ? "Deleted a scheduled task"
      : "A scheduled task may have been deleted";
  }
  if (!isDone) return "A scheduled task may have been created";
  const expression = text.safeParse(input.expression);
  if (!expression.success) return "Scheduled";
  const when = formatSchedule(expression.data);
  return `Scheduled, ${when.charAt(0).toLowerCase()}${when.slice(1)}`;
}

function describeOwnChange(
  toolName: string,
  input: Record<string, unknown>,
  isDone: boolean,
): string | null {
  const title = text.safeParse(input.title).data;
  switch (toolName) {
    case "memory_save":
      return isDone ? "Saved to memory" : "This may have been saved to memory";
    case "schedule":
      return describeSchedule(input, isDone);
    case "panel_save":
      return isDone
        ? `Updated ${title ?? "a list or tracker"}`
        : `${title ?? "A list or tracker"} may have been updated`;
    case "suggest_action":
      return isDone
        ? `Suggested: ${title ?? "something to do"}`
        : "A suggestion may have been added";
    case "brief_publish":
      return isDone
        ? "Published your brief"
        : "Your brief may have been published";
    default:
      return null;
  }
}

/** Our own tools say so in their output when they changed nothing. */
function didOwnToolChange(output: Record<string, unknown>): boolean {
  return (
    output.saved !== false &&
    output.published !== false &&
    output.created !== false &&
    !("error" in output)
  );
}

/**
 * What a call that was meant to change something came to, one entry for each
 * action in it. `output` is null while it hasn't reported back.
 */
export function getCallOutcomes(
  toolName: string,
  input: Record<string, unknown>,
  output: Record<string, unknown> | null,
): CallOutcome[] {
  if (toolName === "approve_request") return describeApproved(output);
  if (toolName === "change_settings") return describeSettings(output);
  const own = describeOwnChange(toolName, input, output !== null);
  if (own !== null) {
    if (output === null) return [{ kind: "uncertain", text: own }];
    if (output.successful === false) {
      return [{ kind: "failed", text: `Didn't work: ${own}` }];
    }
    return didOwnToolChange(output) ? [{ kind: "done", text: own }] : [];
  }

  const batch = batchInput.safeParse(input);
  const calls = batch.success
    ? batch.data.tools.map((tool) =>
        describeAppChange(tool.tool_slug, tool.arguments),
      )
    : [describeAppChange(toolName, input)];
  if (output === null) {
    return calls.map(({ uncertain }) => ({
      kind: "uncertain",
      text: uncertain,
    }));
  }

  const results = batchOutput.safeParse(output);
  const responses =
    results.success && results.data.data.results.length === calls.length
      ? results.data.data.results.map(({ response }) => response)
      : null;
  return calls.map((call, index): CallOutcome => {
    const failure = getToolFailure(responses?.[index] ?? output);
    return failure
      ? { kind: "failed", text: `${call.failed}: ${failure}` }
      : { kind: "done", text: call.done };
  });
}
