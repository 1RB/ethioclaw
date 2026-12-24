import { z } from "zod";

export const delegateSchema = z.object({
  name: z.string().min(1).max(40).describe("The crew member's name"),
  task: z
    .string()
    .min(1)
    .max(8000)
    .describe("Self-contained brief: they can't see this conversation"),
});

export type DelegateInput = z.infer<typeof delegateSchema>;
