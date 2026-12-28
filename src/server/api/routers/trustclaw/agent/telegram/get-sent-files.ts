import { z } from "zod";
import type { StoredPart } from "../stored-content.schema";

const sentFile = z.object({
  sent: z.literal(true),
  fileId: z.string(),
  name: z.string(),
});
export type SentFileRef = z.infer<typeof sentFile>;

/** The files and pictures of a reply, whichever tool sent them. */
export function getSentFiles(parts: StoredPart[]): SentFileRef[] {
  const files = parts.flatMap((part) => {
    const parsed =
      part.type === "dynamic-tool" ? sentFile.safeParse(part.output) : null;
    return parsed?.success ? [parsed.data] : [];
  });
  return [...new Map(files.map((file) => [file.fileId, file])).values()];
}
