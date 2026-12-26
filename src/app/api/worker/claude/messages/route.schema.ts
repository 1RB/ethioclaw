import { z } from "zod";
import { allowedModelSchema } from "~/server/api/routers/trustclaw/allowed-models.schema";

/** The rest is up to the worker, which runs the same code. */
export const workerClaudeInput = z.object({ model: allowedModelSchema });
