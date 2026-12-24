import { z } from "zod";

export const stopRunInput = z.object({ streamId: z.string().uuid() });

export type StopRunInput = z.infer<typeof stopRunInput>;
