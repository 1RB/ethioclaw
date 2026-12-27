import { z } from "zod";

export const prepareUploadInput = z.object({
  name: z.string().min(1).max(500),
  /** What the browser takes it for. "" if it doesn't know. */
  mediaType: z.string().max(200),
  size: z.number().int().positive(),
});
export type PrepareUploadInput = z.infer<typeof prepareUploadInput>;

export const prepareUploadOutput = z.object({
  fileId: z.string(),
  /**
   * PUT the file there with `mediaType` as its Content-Type. Null if there is no
   * bucket: then POST it to `/api/files/upload?fileId=` as octet-stream.
   */
  uploadUrl: z.string().nullable(),
  mediaType: z.string(),
});
