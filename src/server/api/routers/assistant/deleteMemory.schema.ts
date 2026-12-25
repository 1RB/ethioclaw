import { z } from "zod";

export const deleteMemoryInput = z.object({ id: z.string().min(1) });

export type DeleteMemoryInput = z.infer<typeof deleteMemoryInput>;
