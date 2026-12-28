import { getExtension, getExtensionFor } from "./media-type";

const MAX_LENGTH = 150;

/** A name that is safe to show, store and save under. */
export function cleanName(name: string, mediaType: string): string {
  const base =
    name
      // What controls or reorders text, and what separates folders
      .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "")
      .split(/[\\/]/)
      .at(-1)
      ?.replace(/[<>:"|?*]/g, "_")
      .trim()
      .replace(/^\.+/, "") ?? "";
  const extension = getExtension(base);
  const missing = extension ? "" : getExtensionFor(mediaType);
  const full = `${base || "file"}${missing && `.${missing}`}`;
  if (full.length <= MAX_LENGTH) return full;
  const ending = getExtension(full);
  const kept = ending ? MAX_LENGTH - ending.length - 1 : MAX_LENGTH;
  return `${full
    .slice(0, kept)
    .replace(/\p{Cs}/gu, "")
    .trimEnd()}${ending && `.${ending}`}`;
}
