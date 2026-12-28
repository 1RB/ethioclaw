import { z } from "zod";

export const memorySearchSchema = z.object({
  query: z
    .string()
    .describe("What to search for, in English or in the script of a language"),
  maxResults: z
    .number()
    .int()
    .min(1)
    .max(20)
    .optional()
    .describe("Maximum number of results to return (defaults to 8)"),
});

export type MemorySearchInput = z.infer<typeof memorySearchSchema>;
