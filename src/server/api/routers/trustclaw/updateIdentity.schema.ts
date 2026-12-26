import { z } from "zod";

export const writingStyle = z.enum([
  "professional",
  "friendly",
  "playful",
  "lowercase",
  "custom",
]);
export type WritingStyle = z.infer<typeof writingStyle>;

export const customStyle = z
  .string()
  .trim()
  .min(1, "Describe how it should write")
  .max(1500, "Use 1,500 characters or fewer");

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
  /** For "custom". Without it the one saved before counts. */
  customStyle: customStyle.optional(),
});
export type UpdateIdentityInput = z.infer<typeof updateIdentityInput>;
