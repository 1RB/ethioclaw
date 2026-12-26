import { z } from "zod";

export const workerRunInput = z
  .object({ instanceId: z.string().min(1), runId: z.string().uuid() })
  .strict();
