import { posix } from "node:path";
import { FileError } from "../file-error";
import { htmlToText } from "./html-to-text";
import { getAttribute, readXml } from "./read-xml";
import { TextBuilder } from "./text-builder";
import type { ZipReader } from "./zip-reader";

/** The text of a book, chapter after chapter. */
export function readEpub(zip: ZipReader): string {
  let main: string | null = null;
  for (const piece of readXml(
    zip.readText("META-INF/container.xml"),
    zip.time,
  )) {
    if (piece.type === "open" && piece.name === "rootfile") {
      main ??= getAttribute(piece.source, "full-path");
    }
  }
  if (!main || !zip.has(main)) throw new FileError("There is no book in it.");

  const files = new Map<string, string>();
  const text = new TextBuilder();
  for (const piece of readXml(zip.readText(main), zip.time)) {
    if (text.isFull) break;
    if (piece.type !== "open") continue;
    const name = piece.name.replace(/^opf:/, "");
    if (name === "item") {
      const id = getAttribute(piece.source, "id");
      const href = getAttribute(piece.source, "href");
      if (id && href) files.set(id, href);
    }
    if (name !== "itemref") continue;
    const href = files.get(getAttribute(piece.source, "idref") ?? "");
    if (!href) continue;
    let path = href.split("#")[0]!;
    try {
      path = decodeURIComponent(path);
    } catch {
      // A name with a percent sign of its own
    }
    const chapter = zip.readText(posix.join(posix.dirname(main), path));
    text.add(`${htmlToText(chapter, zip.time)}\n\n`);
  }
  return text.toString();
}
