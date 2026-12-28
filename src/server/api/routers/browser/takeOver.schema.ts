import { z } from "zod";
import { sessionName } from "~/server/browser/control/control.schema";

/** `session` as the live view names it. */
export const takeOverInput = z.object({ session: sessionName });
export type TakeOverInput = z.infer<typeof takeOverInput>;
