import { z } from "zod";
import { getToolFailure } from "~/server/api/routers/assistant/get-tool-failure";
import type { ThreadToolPart } from "~/server/api/routers/conversation/thread-message";
import type { ToolLogEntry } from "../../tool-results/tool-log-entry";

const MAY_HAVE_RUN =
  "Stopped before it reported back. It may or may not have gone through.";

const statusOf = z.object({ status: z.string() });
const errorOf = z.object({ error: z.string() });

/** `isRunning` is false once the reply has ended, when an open call can no longer finish. */
export function toToolEntry(
  part: ThreadToolPart,
  isRunning: boolean,
): ToolLogEntry {
  const entry = {
    id: part.toolCallId,
    toolName: part.toolName,
    args: part.input,
    result: part.output ?? undefined,
    error: null,
  };

  if (part.state === "output-error") {
    const failure = errorOf.safeParse(part.output);
    return {
      ...entry,
      status: "error",
      error: failure.success ? failure.data.error : "It didn't work",
    };
  }
  if (part.state !== "output-available") {
    if (isRunning) return { ...entry, status: "executing" };
    // Without its full input a call never started, so there is nothing to doubt.
    const mayHaveRun = part.state === "input-available";
    return {
      ...entry,
      status: "stopped",
      error: mayHaveRun && part.effect !== "read" ? MAY_HAVE_RUN : null,
    };
  }

  const status = statusOf.safeParse(part.output);
  if (part.effect === "held" || status.data?.status === "approval_required") {
    return { ...entry, status: "held" };
  }
  if (part.effect === "skipped") {
    return {
      ...entry,
      status: "stopped",
      error: "Skipped to read your message",
    };
  }
  // The schedule tool, which asks about the real time first
  if (part.output?.created === false) {
    return {
      ...entry,
      status: "stopped",
      error: "Nothing was scheduled yet",
    };
  }
  // Its output is left out where it changed nothing
  if (part.toolName === "change_settings" && part.output?.changed !== true) {
    return { ...entry, status: "stopped", error: "Nothing was changed" };
  }
  const error = part.output && getToolFailure(part.output);
  return {
    ...entry,
    status: error ? "error" : "complete",
    error: error ?? null,
  };
}
