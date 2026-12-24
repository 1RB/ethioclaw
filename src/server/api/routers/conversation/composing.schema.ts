import { z } from "zod";

export const composingOutput = z.object({ until: z.date() });
export type ComposingOutput = z.infer<typeof composingOutput>;
