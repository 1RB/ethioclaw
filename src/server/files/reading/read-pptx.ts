import { FileError } from "../file-error";
import { getRelations } from "./get-relations";
import type { ReadingTime } from "./reading-time";
import { getAttribute, readXml } from "./read-xml";
import { TextBuilder } from "./text-builder";
import type { ZipReader } from "./zip-reader";

function addSlide(text: TextBuilder, source: string, time: ReadingTime): void {
  let isText = false;
  let isInCell = false;
  /** The number of the slide, which stands in its notes too. */
  let isField = false;
  for (const piece of readXml(source, time)) {
    if (text.isFull) return;
    if (piece.type === "text") {
      if (isText && !isField) text.add(piece.text);
      continue;
    }
    const isOpen = piece.type === "open";
    if (piece.name === "a:t") isText = isOpen && !piece.isEmpty;
    if (piece.name === "a:fld") isField = isOpen;
    if (piece.name === "a:br" && isOpen) text.add("\n");
    if (piece.name === "a:tc") {
      isInCell = isOpen;
      if (!isOpen) text.add("| ");
    }
    if (piece.name === "a:p" && !isOpen) text.add(isInCell ? " " : "\n");
    if (piece.name === "a:tr" && !isOpen) text.add("\n");
  }
}

/** The text of a presentation, slide by slide, with the notes of each. */
export function readPptx(zip: ZipReader): string {
  const main = "ppt/presentation.xml";
  if (!zip.has(main)) throw new FileError("There is no presentation in it.");
  const relations = getRelations(zip, main);
  const slides = new Set<string>();
  for (const piece of readXml(zip.readText(main), zip.time)) {
    if (piece.type !== "open" || piece.name !== "p:sldId") continue;
    const part = relations.get(getAttribute(piece.source, "r:id") ?? "");
    if (part) slides.add(part);
  }
  const text = new TextBuilder();
  for (const [index, part] of [...slides].entries()) {
    if (text.isFull) break;
    text.add(`\n\n## Slide ${index + 1}\n`);
    addSlide(text, zip.readText(part), zip.time);
    const notes = [...getRelations(zip, part).values()].find((target) =>
      target.includes("/notesSlides/"),
    );
    if (!notes) continue;
    const said = new TextBuilder();
    addSlide(said, zip.readText(notes), zip.time);
    if (said.toString()) text.add(`\nNotes: ${said.toString()}\n`);
  }
  return text.toString();
}
