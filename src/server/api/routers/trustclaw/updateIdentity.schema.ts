import { z } from "zod";

export const writingStyle = z.enum([
  "professional",
  "friendly",
  "playful",
  "lowercase",
]);
export type WritingStyle = z.infer<typeof writingStyle>;

/** Only what is named changes. */
export const updateIdentityInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name")
    .max(50, "Use 50 characters or fewer")
    .regex(/^[^\r\n]*$/, "Use one line")
    .optional(),
  /** Null goes back to how it writes by itself. */
  writingStyle: writingStyle.nullable().optional(),
});
export type UpdateIdentityInput = z.infer<typeof updateIdentityInput>;
