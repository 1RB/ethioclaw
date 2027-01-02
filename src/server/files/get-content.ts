import { db } from "~/server/clients/db";
import type { AiBudget } from "~/server/api/routers/trustclaw/ai-limit/ai-budget";
import { TRANSCRIPT_PRICE } from "~/server/api/routers/trustclaw/ai-limit/model-prices";
import { FileError } from "./file-error";
import { fileInfoSelect, toFileInfo, type FileInfo } from "./file-info";
import { readFile } from "./read-file";
import { getKind } from "./reading/get-kind";
import { readContent, type FileContent } from "./reading/read-content";
import { transcribe } from "./reading/transcribe";

export interface StoredContent {
  file: FileInfo;
  content: Exclude<FileContent, { type: "sound" }>;
}

async function listen(
  instanceId: string,
  fileId: string,
  budget: AiBudget,
): Promise<StoredContent["content"]> {
  if (!budget.hasRoomForExtras) {
    return {
      type: "unreadable",
      reason:
        "No more recordings can be listened to today. The user's own API key doesn't cover that.",
    };
  }
  try {
    const transcript = await transcribe(instanceId, fileId);
    if (!transcript) {
      return {
        type: "unreadable",
        reason:
          "Recordings can't be listened to here, since that isn't set up.",
      };
    }
    await budget.add(Math.ceil((transcript.seconds / 60) * TRANSCRIPT_PRICE));
    if (!transcript.text) {
      return { type: "unreadable", reason: "Nothing is said in it." };
    }
    return { type: "text", text: transcript.text };
  } catch (error) {
    if (!(error instanceof FileError)) {
      console.error("[files] transcribing failed:", error);
    }
    return {
      type: "unreadable",
      reason:
        error instanceof FileError
          ? error.message
          : "It couldn't be listened to right now. It may work later.",
    };
  }
}

/**
 * What there is to read in a stored file. Its text is kept, so that it is read and
 * paid for once. Throws a FileError if the file is gone.
 */
export async function getContent(
  instanceId: string,
  fileId: string,
  budget: AiBudget,
): Promise<StoredContent> {
  const row = await db.storedFile.findFirst({
    where: { id: fileId, instanceId, status: "ready" },
    select: { ...fileInfoSelect, extracted: true, pages: true },
  });
  if (!row) throw new FileError("There is no such file, or it was deleted.");
  const file = toFileInfo(row);
  const kind = getKind(file.name, file.mediaType);
  if (row.extracted) {
    return { file, content: { type: "text", text: row.extracted } };
  }
  if (kind === "image") {
    return { file, content: { type: "image", mediaType: file.mediaType } };
  }
  if (kind === "pdf" && row.pages) {
    return { file, content: { type: "pdf", pages: row.pages } };
  }

  const keep = async (data: { extracted: string } | { pages: number }) => {
    await db.storedFile.updateMany({ where: { id: fileId, instanceId }, data });
  };
  if (kind === "audio" || kind === "video") {
    const content = await listen(instanceId, fileId, budget);
    if (content.type === "text") await keep({ extracted: content.text });
    return { file, content };
  }
  const { bytes } = await readFile(instanceId, fileId);
  const content = readContent({ ...file, bytes });
  if (content.type === "text") await keep({ extracted: content.text });
  if (content.type === "pdf") await keep({ pages: content.pages });
  return {
    file,
    content:
      content.type === "sound"
        ? { type: "unreadable", reason: "It is a recording." }
        : content,
  };
}
