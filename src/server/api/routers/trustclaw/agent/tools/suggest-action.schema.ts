import { z } from "zod";

export const suggestActionSchema = z.object({
  title: z.string().min(1).max(120).describe("What needs doing, e.g. 'Reply to Sara about Friday'"),
  detail: z.string().max(400).optional().describe("One line of context"),
  actionLabel: z.string().min(1).max(24).describe("Button text, e.g. 'Draft reply'"),
  prompt: z
    .string()
    .min(1)
    .max(1000)
    .describe("The request sent to you if the user taps the button"),
});

export type SuggestActionInput = z.infer<typeof suggestActionSchema>;
