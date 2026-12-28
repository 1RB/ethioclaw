import { z } from "zod";
import { browserCall, typedSecret } from "~/server/browser/browser-call.schema";
import { controlRequest } from "~/server/browser/control/control.schema";
import { watchRequest } from "~/server/browser/live/live-event.schema";

export const workerBrowserInput = z
  .object({
    key: z.string().startsWith("browser:"),
    call: browserCall,
    secrets: z.array(typedSecret).max(40).default([]),
    /** The reply whose card shows how the page looks afterwards. */
    messageId: z.string().nullable(),
  })
  .strict();

export const workerWatchInput = z.object({ watch: watchRequest }).strict();
export const workerControlInput = z
  .object({ control: controlRequest })
  .strict();
