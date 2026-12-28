import { z } from "zod";

export const deleteSavedLoginInput = z.object({ id: z.string().min(1) });

export type DeleteSavedLoginInput = z.infer<typeof deleteSavedLoginInput>;
