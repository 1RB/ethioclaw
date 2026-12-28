import type { ShownFile } from "./shown-file";

const previews = new Map<string, string>();

/** For a picture that was added on this page, which needn't be loaded again. */
export function setLocalPreview(fileId: string, url: string): void {
  previews.set(fileId, url);
}

export function getFileSource(file: ShownFile): string {
  const preview = file.type === "file" ? previews.get(file.fileId) : undefined;
  return preview ?? file.url;
}
