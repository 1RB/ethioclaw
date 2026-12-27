import { FileError } from "../file-error";
import type { ReadingTime } from "./reading-time";
import { getAttribute, readXml } from "./read-xml";
import { TextBuilder } from "./text-builder";
import type { ZipReader } from "./zip-reader";

function addPart(text: TextBuilder, source: string, time: ReadingTime): void {
  let isText = false;
  let cellDepth = 0;
  for (const piece of readXml(source, time)) {
    if (text.isFull) return;
    if (piece.type === "text") {
      if (isText) text.add(piece.text);
      continue;
    }
    const isOpen = piece.type === "open";
    switch (piece.name) {
      case "w:t":
        isText = isOpen && !piece.isEmpty;
        break;
      case "w:tab":
        if (isOpen) text.add("\t");
        break;
      case "w:br":
      case "w:cr":
        if (isOpen) text.add("\n");
        break;
      case "w:pStyle": {
        const style = isOpen ? getAttribute(piece.source, "w:val") : null;
        const level = /^(?:heading|berschrift|titre)\s?([1-6])$/i.exec(
          style ?? "",
        );
        if (level) text.add(`${"#".repeat(Number(level[1]))} `);
        else if (style === "Title") text.add("# ");
        break;
      }
      case "w:numPr":
        if (isOpen) text.add("- ");
        break;
      case "w:p":
        if (!isOpen || piece.isEmpty) text.add(cellDepth > 0 ? " " : "\n\n");
        break;
      case "w:tc":
        cellDepth += isOpen ? 1 : -1;
        if (!isOpen) text.add("| ");
        break;
      case "w:tr":
        if (!isOpen) text.add("\n");
        break;
    }
  }
}

/** The text of a Word document, with headings, lists and tables. */
export function readDocx(zip: ZipReader): string {
  const main = zip.readText("word/document.xml");
  if (!main) throw new FileError("There is no document in it.");
  const text = new TextBuilder();
  addPart(text, main, zip.time);
  for (const part of ["word/footnotes.xml", "word/comments.xml"]) {
    if (!zip.has(part)) continue;
    const notes = new TextBuilder();
    addPart(notes, zip.readText(part), zip.time);
    if (notes.toString()) {
      text.add(
        `\n\n${part.includes("comments") ? "Comments" : "Footnotes"}:\n${notes.toString()}`,
      );
    }
  }
  return text.toString();
}
