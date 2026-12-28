import { z } from "zod";

export const signOutInput = z.object({
  /** As `browser.listSites` names it. Null for everywhere. */
  site: z.string().min(1).max(255).nullable(),
});
export type SignOutInput = z.infer<typeof signOutInput>;
