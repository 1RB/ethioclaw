import { z } from "zod";
import { sessionName, userStep } from "~/server/browser/control/control.schema";

export const actInput = z.object({
  session: sessionName,
  /** Done in this order. Send the next ones only once these were answered. */
  steps: z.array(userStep).min(1).max(50),
});
export type ActInput = z.input<typeof actInput>;
