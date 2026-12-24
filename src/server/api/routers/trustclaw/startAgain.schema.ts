import { z } from "zod";

export const startAgainOutput = z.object({ id: z.string() });
export type StartAgainOutput = z.infer<typeof startAgainOutput>;
