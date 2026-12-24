import { z } from "zod";

export const deletePanelInput = z.object({ id: z.string().min(1) });

export type DeletePanelInput = z.infer<typeof deletePanelInput>;
