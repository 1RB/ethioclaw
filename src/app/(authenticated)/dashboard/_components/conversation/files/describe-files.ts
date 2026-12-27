import { isPicture, type ShownFile } from "./shown-file";

/** What files are called where a message has no words. "" without any. */
export function describeFiles(files: ShownFile[]): string {
  const [first] = files;
  if (!first) return "";
  if (files.every(isPicture)) {
    return files.length === 1 ? "Photo" : `${files.length} photos`;
  }
  const name =
    first.type === "image"
      ? "Photo"
      : first.isVoice
        ? "Voice message"
        : first.name;
  return files.length === 1 ? name : `${name} and ${files.length - 1} more`;
}
