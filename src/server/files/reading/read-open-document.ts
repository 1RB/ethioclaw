import { FileError } from "../file-error";
import { getAttribute, readXml } from "./read-xml";
import { cutCell, TextBuilder } from "./text-builder";
import type { ZipReader } from "./zip-reader";

/** Empty cells up to the edge of a sheet are stored as one that repeats. */
const MAX_REPEATS = 50;
const MAX_COLUMNS = 500;
const MAX_SPACES = 100;

/** The text of an odt, ods or odp file. */
export function readOpenDocument(zip: ZipReader): string {
  const source = zip.readText("content.xml");
  if (!source) throw new FileError("There is no document in it.");
  const text = new TextBuilder();
  let depth = 0;
  let isInBody = false;
  let row: string[] = [];
  let cell: string | null = null;
  let repeats = 1;
  const add = (piece: string) => {
    if (cell === null) text.add(piece);
    else cell += piece;
  };

  for (const piece of readXml(source, zip.time)) {
    if (text.isFull) break;
    if (piece.type === "text") {
      if (isInBody && depth > 0) add(piece.text);
      continue;
    }
    const isOpen = piece.type === "open";
    const isStart = isOpen && !piece.isEmpty;
    switch (piece.name) {
      case "office:body":
        isInBody = isStart;
        break;
      case "text:h":
        if (isStart) {
          const level = Number(
            getAttribute(piece.source, "text:outline-level") ?? 1,
          );
          add(`${"#".repeat(Math.min(6, Math.max(1, level)))} `);
        }
      // falls through
      case "text:p":
        if (isStart) depth++;
        else {
          if (!isOpen) depth--;
          add(cell === null ? "\n\n" : " ");
        }
        break;
      case "text:s":
        if (isOpen) {
          const count = Number(getAttribute(piece.source, "text:c") ?? 1);
          add(" ".repeat(Math.min(MAX_SPACES, Math.max(1, count || 1))));
        }
        break;
      case "text:tab":
        if (isOpen) add("\t");
        break;
      case "text:line-break":
        if (isOpen) add("\n");
        break;
      case "draw:page":
        if (isStart) {
          text.add(
            `\n\n## ${getAttribute(piece.source, "draw:name") ?? "Page"}\n`,
          );
        }
        break;
      case "table:table":
        if (isStart) {
          text.add(
            `\n\n## ${getAttribute(piece.source, "table:name") ?? "Table"}\n`,
          );
        }
        break;
      case "table:table-row":
        if (isStart) row = [];
        else if (!isOpen) {
          while (row.at(-1) === "") row.pop();
          if (row.length > 0) text.add(`${row.join(" | ")}\n`);
        }
        break;
      case "table:table-cell":
      case "table:covered-table-cell":
        if (isOpen) {
          const count = Number(
            getAttribute(piece.source, "table:number-columns-repeated") ?? 1,
          );
          repeats = Math.min(MAX_REPEATS, Math.max(1, count || 1));
          cell = "";
        }
        if (!isStart) {
          const value = cutCell((cell ?? "").trim());
          for (
            let index = 0;
            index < repeats && row.length < MAX_COLUMNS;
            index++
          )
            row.push(value);
          cell = null;
        }
        break;
    }
  }
  return text.toString();
}
