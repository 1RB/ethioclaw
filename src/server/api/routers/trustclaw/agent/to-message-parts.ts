import type { StepResult, ToolSet } from "ai";
import { toPlainRecordSafe } from "./context/build-context";
import type {
  StoredPart,
  StoredTextPart,
  StoredToolPart,
} from "./stored-content.schema";
import { stripToolResultEchoes } from "./strip-tool-echoes";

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
}

/** An unsettled call keeps the state "input-available". */
export function toToolPart({
  toolCallId,
  toolName,
  input,
  output,
  interrupted = false,
}: RecordedCall): StoredToolPart {
  const isSettled = output !== null && !interrupted;
  return {
    type: "dynamic-tool",
    toolCallId,
    toolName,
    state: isSettled ? "output-available" : "input-available",
    input,
    output: isSettled ? output : { ...NO_REPORT, ...output },
  };
}

export function toTextParts(text: string): StoredTextPart[] {
  const stripped = stripToolResultEchoes(text);
  return stripped ? [{ type: "text", text: stripped }] : [];
}

/**
 * Converts finished steps to the UIMessage parts stored on the message row.
 * `interrupted` holds calls that were cut off, by id. They take precedence over
 * the error the step reports for them, which would say they didn't happen.
 */
export function toMessageParts(
  steps: StepResult<ToolSet>[],
  interrupted = new Map<string, RecordedCall>(),
): StoredPart[] {
  return steps.flatMap((step) => [
    ...step.toolCalls.map((call) => {
      const cutOff = interrupted.get(call.toolCallId);
      if (cutOff) return toToolPart(cutOff);
      // Matched by id: calls that threw have no entry in toolResults.
      const result = step.toolResults.find(
        (r) => r.toolCallId === call.toolCallId,
      );
      const failure = step.content.find(
        (part) =>
          part.type === "tool-error" && part.toolCallId === call.toolCallId,
      );
      return toToolPart({
        toolCallId: call.toolCallId,
        toolName: call.toolName,
        input: toPlainRecordSafe(call.input),
        output: result
          ? toPlainRecordSafe(result.output)
          : failure
            ? { successful: false, error: "The tool failed to run" }
            : null,
      });
    }),
    ...toTextParts(step.text),
  ]);
}
