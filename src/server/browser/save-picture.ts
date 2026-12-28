import type { FileInfo } from "~/server/files/file-info";
import { saveFile } from "~/server/files/save-file";
import { findSession } from "./session-store";

/** Keeps a picture that was just taken as a file of the conversation. */
export async function savePicture(
  key: string,
  instanceId: string,
  { pictureId, name }: { pictureId: string; name: string },
): Promise<FileInfo> {
  const bytes = findSession(key)?.pictures.get(pictureId);
  if (!bytes) throw new Error("The picture is gone");
  return saveFile(instanceId, {
    name,
    mediaType: "image/jpeg",
    bytes,
    origin: "browser",
  });
}
