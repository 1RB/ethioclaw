import { z } from "zod";

export const getAuthLinkInput = z.object({
  toolkit: z.string().min(1),
  /** Where the sign-in leads back to. */
  returnTo: z.enum(["apps", "thread"]).default("apps"),
});

export type GetAuthLinkInput = z.input<typeof getAuthLinkInput>;
