import { z } from "zod";

export const MAX_CREW = 12;

export const saveCrewMemberInput = z.object({
  id: z.string().min(1).optional(),
  name: z
    .string()
    .trim()
    .min(1, "Give them a name")
    .max(40)
    .regex(/^[\p{L}\p{M}\p{N}_-]+$/u, "Use one word, so you can @mention them"),
  emoji: z.string().trim().min(1, "Pick an emoji").max(16),
  role: z.string().trim().min(1, "Say what they do").max(120),
  instructions: z.string().trim().max(4000),
});

export type SaveCrewMemberInput = z.infer<typeof saveCrewMemberInput>;
