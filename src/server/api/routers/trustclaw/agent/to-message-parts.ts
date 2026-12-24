import type { StepResult, ToolSet } from "ai";
import { toPlainRecordSafe } from "./context/build-context";
import { stripToolResultEchoes } from "./strip-tool-echoes";

/** Converts finished steps to the UIMessage parts stored on the message row. */
export function toMessageParts(
  steps: StepResult<ToolSet>[],
): Array<Record<string, unknown>> {
  return steps.flatMap((step) => {
    const calls = step.toolCalls.map((call) => {
      // Matched by id: calls that threw have no entry in toolResults.
      const result = step.toolResults.find(
        (r) => r.toolCallId === call.toolCallId,
      );
      const failure = step.content.find(
        (part) =>
          part.type === "tool-error" && part.toolCallId === call.toolCallId,
      );
      const output = result
        ? toPlainRecordSafe(result.output)
        : failure
          ? { successful: false, error: "The tool failed to run" }
          : null;
      return {
        type: "dynamic-tool",
        toolCallId: call.toolCallId,
        toolName: call.toolName,
        state: output ? "output-available" : "input-available",
        input: toPlainRecordSafe(call.input),
        output: output ?? {},
      };
    });
    const text = stripToolResultEchoes(step.text);
    return text ? [...calls, { type: "text", text }] : calls;
  });
}
