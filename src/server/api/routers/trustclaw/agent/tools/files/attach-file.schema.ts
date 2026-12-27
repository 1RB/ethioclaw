import { z } from "zod";

export const attachFileInput = z.object({
  fileId: z.string(),
  toolSlug: z
    .string()
    .regex(/^[A-Z0-9_]{3,120}$/, "The slug of an app tool")
    .describe("The app tool it is for, such as GMAIL_SEND_EMAIL"),
});
export type AttachFileInput = z.infer<typeof attachFileInput>;
