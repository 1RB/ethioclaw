import { z } from "zod";

export const listFilesInput = z.object({
  name: z.string().max(200).optional().describe("Part of its name"),
});
export type ListFilesInput = z.infer<typeof listFilesInput>;
