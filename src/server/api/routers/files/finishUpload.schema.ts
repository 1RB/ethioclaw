import { z } from "zod";

export const finishUploadInput = z.object({ fileId: z.string().min(1) });
export type FinishUploadInput = z.infer<typeof finishUploadInput>;

export const finishUploadOutput = z.object({
  fileId: z.string(),
  name: z.string(),
  mediaType: z.string(),
  size: z.number(),
  width: z.number().optional(),
  height: z.number().optional(),
});
export type FinishUploadOutput = z.infer<typeof finishUploadOutput>;
