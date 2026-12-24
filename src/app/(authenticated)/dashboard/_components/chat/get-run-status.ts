import type { UIMessage } from "@ai-sdk/react";
import { z } from "zod";

const runMetadata = z.object({
  runStatus: z.enum(["running", "complete", "stopped", "failed"]),
});

export type RunStatus = z.infer<typeof runMetadata>["runStatus"];

/** How the run behind a stored reply went. Undefined for one sent just now. */
export function getRunStatus({ metadata }: UIMessage): RunStatus | undefined {
  return runMetadata.safeParse(metadata).data?.runStatus;
}
