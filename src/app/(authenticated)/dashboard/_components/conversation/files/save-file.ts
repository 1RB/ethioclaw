import type { ShownFile } from "./shown-file";

/**
 * Saves a file to the device. From a button, since holding a link brings up the
 * phone's own menu instead of ours.
 */
export function saveFile(file: ShownFile): void {
  const link = document.createElement("a");
  link.href = file.type === "file" ? `${file.url}?download=1` : file.url;
  link.download = file.type === "file" ? file.name : "Photo";
  document.body.append(link);
  link.click();
  link.remove();
}
