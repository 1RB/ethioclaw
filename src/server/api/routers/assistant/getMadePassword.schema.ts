import { z } from "zod";

export const getMadePasswordInput = z.object({ id: z.string().min(1) });

export type GetMadePasswordInput = z.infer<typeof getMadePasswordInput>;
