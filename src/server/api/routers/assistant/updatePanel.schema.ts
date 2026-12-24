import { z } from "zod";

export const updatePanelInput = z.object({
  id: z.string().min(1),
  pinned: z.boolean().optional(),
  check: z
    .object({
      block: z.number().int().nonnegative(),
      item: z.number().int().nonnegative(),
      text: z.string(),
      done: z.boolean(),
    })
    .optional(),
});

export type UpdatePanelInput = z.infer<typeof updatePanelInput>;
