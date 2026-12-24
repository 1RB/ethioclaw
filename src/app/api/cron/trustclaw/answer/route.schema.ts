import { z } from "zod";

export const answerInput = z.object({ instanceId: z.string().min(1) }).strict();
