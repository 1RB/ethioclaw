import { z } from "zod";
import { sessionName } from "~/server/browser/control/control.schema";

export const handBackInput = z.object({ session: sessionName });
export type HandBackInput = z.infer<typeof handBackInput>;
