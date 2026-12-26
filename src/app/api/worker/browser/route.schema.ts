import { z } from "zod";
import { browserCall, typedSecret } from "~/server/browser/browser-call.schema";

export const workerBrowserInput = z
  .object({
    key: z.string().startsWith("browser:"),
    call: browserCall,
    secrets: z.array(typedSecret).max(40).default([]),
  })
  .strict();
