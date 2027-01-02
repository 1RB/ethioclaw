import { z } from "zod";
import { ownKeyState } from "../trustclaw/ai-limit/ai-usage.schema";

export const getOwnKeyOutput = z
  .object({
    /** Its last characters. The key itself never leaves the server. */
    ending: z.string(),
    state: ownKeyState,
    /** About what it cost today, in US dollars. */
    spentToday: z.number().nonnegative(),
  })
  .nullable();
export type GetOwnKeyOutput = z.infer<typeof getOwnKeyOutput>;
