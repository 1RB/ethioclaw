import { z } from "zod";

export const discardUploadInput = z.object({ fileId: z.string().min(1) });
export type DiscardUploadInput = z.infer<typeof discardUploadInput>;
