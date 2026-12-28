import { z } from "zod";

/** What the cat does while a step runs. */
export const liveAct = z.enum(["searching", "reading", "working", "asking"]);
export type LiveAct = z.infer<typeof liveAct>;
