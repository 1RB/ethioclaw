import { z } from "zod";
import { browserCall } from "~/server/browser/browser-call.schema";

export const workerBrowserInput = z
  .object({ key: z.string().startsWith("browser:"), call: browserCall })
  .strict();
