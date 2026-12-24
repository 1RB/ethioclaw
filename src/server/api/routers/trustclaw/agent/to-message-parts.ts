import type { StepResult, ToolSet } from "ai";
import { toPlainRecordSafe } from "./context/build-context";
import type {
  StoredPart,
  StoredTextPart,
  StoredToolPart,
} from "./stored-content.schema";
import { stripToolResultEchoes } from "./strip-tool-echoes";
import type { ToolEffect } from "./tool-effect.schema";

const NO_REPORT = {
  successful: false,
  error: "This was interrupted. It may or may not have gone through.",
};

export interface RecordedCall {
  toolCallId: string;
  toolName: string;
  input: Record<string, unknown>;
  /** null until the call has reported back */
  output: Record<string, unknown> | null;
  /** The run ended during the call, so an output it gave can't be relied on. */
  interrupted?: boolean;
  /** Unknown until the call was looked at, which counts as a change. */
  effect?: ToolEffect;
}

/** An unsettled call keeps the state "input-available". */
export function toToolPart({
  toolCallId,
  toolName,
  input,
  output,
  interrupted = false,
  effect,
}: RecordedCall): StoredToolPart {
  const isSettled = output !== null && !interrupted;
  return {
    type: "dynamic-tool",
    toolCallId,
    toolName,
    state: isSettled ? "output-available" : "input-available",
    input,
    output: isSettled ? output : { ...NO_REPORT, ...output },
    ...(effect && { effect }),
  };
}

export function toTextParts(text: string): StoredTextPart[] {
  const stripped = stripToolResultEchoes(text);
  return stripped ? [{ type: "text", text: stripped }] : [];
}

/**
 * Converts finished steps to the parts stored on the message row, in the order
 * they were streamed. `recorded` holds the calls that ran, by id. A call without
 * an entry never got that far, for example because its input was invalid.
 */
export function toMessageParts(
  steps: StepResult<ToolSet>[],
  recorded: Map<string, RecordedCall>,
): StoredPart[] {
  return steps.flatMap((step) =>
    step.content.flatMap((part): StoredPart[] => {
      if (part.type === "text") return toTextParts(part.text);
      if (part.type !== "tool-call") return [];
      const call = recorded.get(part.toolCallId);
      return [
        toToolPart(
          call ?? {
            toolCallId: part.toolCallId,
            toolName: part.toolName,
            input: toPlainRecordSafe(part.input),
            output: { successful: false, error: "This call wasn't valid" },
            effect: "read",
          },
        ),
      ];
    }),
  );
}
