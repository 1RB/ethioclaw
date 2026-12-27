import { z } from "zod";

export const getStillInput = z.object({ messageId: z.string().min(1) });
export type GetStillInput = z.infer<typeof getStillInput>;
