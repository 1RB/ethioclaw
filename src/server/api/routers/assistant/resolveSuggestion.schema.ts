import { z } from "zod";

export const resolveSuggestionInput = z.object({
  id: z.string().min(1),
  status: z.enum(["done", "dismissed"]),
});

export type ResolveSuggestionInput = z.infer<typeof resolveSuggestionInput>;
