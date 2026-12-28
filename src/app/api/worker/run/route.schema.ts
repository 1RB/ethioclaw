import { z } from "zod";

/**
 * Raise it whenever a worker with the version before would answer wrongly, such as
 * after a new kind of message part. It refuses the run then, and the app does it by
 * itself until the worker is updated, which can take an hour.
 */
export const RUN_VERSION = 2;

export const workerRunInput = z
  .object({
    instanceId: z.string().min(1),
    runId: z.string().uuid(),
    version: z.literal(RUN_VERSION),
  })
  .strict();
export type WorkerRunInput = z.infer<typeof workerRunInput>;
