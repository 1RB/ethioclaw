import { z } from "zod";
import { getFileUrl } from "~/server/api/routers/conversation/get-file-url";
import type {
  ThreadFilePart,
  ThreadPart,
} from "~/server/api/routers/conversation/thread-message";

const sentFile = z.object({
  sent: z.literal(true),
  fileId: z.string(),
  name: z.string(),
  mediaType: z.string(),
  size: z.number(),
  width: z.number().optional(),
  height: z.number().optional(),
});

/** The file that a call of the assistant gave them, whichever tool it was. */
export function getSentFile(part: ThreadPart): ThreadFilePart | null {
  if (part.type !== "dynamic-tool" || part.state !== "output-available") {
    return null;
  }
  const parsed = sentFile.safeParse(part.output);
  if (!parsed.success) return null;
  const { fileId, name, mediaType, size, width, height } = parsed.data;
  return {
    type: "file",
    fileId,
    name,
    mediaType,
    size,
    url: getFileUrl(fileId),
    width: width ?? null,
    height: height ?? null,
    isVoice: false,
  };
}
