import { z } from "zod";

export const addMemoryInput = z.object({
  content: z.string().trim().min(1, "Write something to remember").max(2000),
});

export type AddMemoryInput = z.infer<typeof addMemoryInput>;
