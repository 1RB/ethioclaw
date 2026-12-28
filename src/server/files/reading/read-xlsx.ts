import moment from "moment";
import { FileError } from "../file-error";
import { getRelations } from "./get-relations";
import type { ReadingTime } from "./reading-time";
import { getAttribute, readXml } from "./read-xml";
import { cutCell, MAX_TEXT_CHARS, TextBuilder } from "./text-builder";
import type { ZipReader } from "./zip-reader";

const MAX_COLUMNS = 500;
/** The most that Excel takes. */
const MAX_FORMAT_CHARS = 255;
/** Numbers of formats that every Excel knows by itself. */
const DATE_FORMATS = new Set([
  14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36,
  45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58,
]);
const DAY_MS = 86_400_000;

function readSharedTexts(source: string, time: ReadingTime): string[] {
  const texts: string[] = [];
  let current = "";
  let isText = false;
  /** How a word is said, beside Japanese ones. */
  let isPhonetic = false;
  for (const piece of readXml(source, time)) {
    if (piece.type === "text") {
      if (isText && !isPhonetic) current += piece.text;
      continue;
    }
    const isOpen = piece.type === "open";
    if (piece.name === "t") isText = isOpen && !piece.isEmpty;
    if (piece.name === "rPh") isPhonetic = isOpen;
    if (piece.name !== "si") continue;
    if (isOpen && !piece.isEmpty) current = "";
    else texts.push(isOpen ? "" : cutCell(current));
  }
  return texts;
}

/** Which of the cell styles show a number as a date. */
function readDateStyles(source: string, time: ReadingTime): boolean[] {
  const custom = new Set<number>();
  const styles: boolean[] = [];
  let isInCells = false;
  for (const piece of readXml(source, time)) {
    if (piece.type === "text") continue;
    if (piece.name === "cellXfs") isInCells = piece.type === "open";
    if (piece.type !== "open") continue;
    const id = Number(getAttribute(piece.source, "numFmtId") ?? 0);
    if (piece.name === "numFmt") {
      const code = (getAttribute(piece.source, "formatCode") ?? "")
        .slice(0, MAX_FORMAT_CHARS)
        .replace(/"[^"]*"|\\.|\[(?!h+\]|m+\]|s+\])[^[\]]*\]/gi, "")
        .toLowerCase();
      if (/[ymdhs]/.test(code)) custom.add(id);
    }
    if (piece.name === "xf" && isInCells) {
      styles.push(DATE_FORMATS.has(id) || custom.has(id));
    }
  }
  return styles;
}

function toDate(serial: number, is1904: boolean): string {
  if (serial < 0 || serial > 2_958_466) return String(serial);
  const epoch = is1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const time = moment.utc(epoch + Math.round(serial * DAY_MS));
  if (serial < 1) return time.format("HH:mm:ss");
  return time.format(serial % 1 === 0 ? "YYYY-MM-DD" : "YYYY-MM-DD HH:mm:ss");
}

/** "AB12" -> 27 */
function getColumn(reference: string): number {
  let column = 0;
  for (const char of /^[A-Z]{1,3}/.exec(reference)?.[0] ?? "") {
    column = column * 26 + char.charCodeAt(0) - 64;
  }
  return column - 1;
}

function toCsvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

interface Workbook {
  shared: string[];
  dateStyles: boolean[];
  is1904: boolean;
}

function addSheet(
  text: TextBuilder,
  source: string,
  { shared, dateStyles, is1904 }: Workbook,
  time: ReadingTime,
): void {
  let row: string[] = [];
  /** Many cells can hold the same long text, so a row is cut before it is joined. */
  let rowLength = 0;
  let column = -1;
  let type = "";
  let style = 0;
  let value = "";
  let formula = "";
  let reading: "value" | "formula" | null = null;

  const endCell = () => {
    if (column >= MAX_COLUMNS || rowLength >= MAX_TEXT_CHARS) return;
    let shown = value;
    if (type === "s") shown = shared[Number(value)] ?? "";
    else if (type === "b") shown = value === "1" ? "TRUE" : "FALSE";
    else if ((type === "" || type === "n") && value && dateStyles[style]) {
      shown = toDate(Number(value), is1904);
    }
    if (!shown && formula) shown = `=${formula}`;
    if (shown) {
      while (row.length < column) row.push("");
      const cell = toCsvCell(cutCell(shown));
      row[column] = cell;
      rowLength += cell.length;
    }
  };

  for (const piece of readXml(source, time)) {
    if (text.isFull) return;
    if (piece.type === "text") {
      if (reading === "value") value += piece.text;
      if (reading === "formula") formula += piece.text;
      continue;
    }
    const isOpen = piece.type === "open";
    const isStart = isOpen && !piece.isEmpty;
    switch (piece.name) {
      case "row":
        if (isStart) {
          row = [];
          rowLength = 0;
          column = -1;
        } else if (!isOpen) {
          if (row.length > 0) text.add(`${row.join(",")}\n`);
          row = [];
        }
        break;
      case "c":
        if (isOpen) {
          const reference = getAttribute(piece.source, "r");
          column = reference ? getColumn(reference) : column + 1;
          type = getAttribute(piece.source, "t") ?? "";
          style = Number(getAttribute(piece.source, "s") ?? 0);
          value = "";
          formula = "";
        } else endCell();
        break;
      case "v":
      case "t":
        reading = isStart ? "value" : null;
        break;
      case "f":
        reading = isStart ? "formula" : null;
        break;
    }
  }
}

/** Every sheet of an Excel file as CSV, with dates as dates. */
export function readXlsx(zip: ZipReader): string {
  const source = zip.readText("xl/workbook.xml");
  if (!source) throw new FileError("There is no workbook in it.");
  const { time } = zip;
  const relations = getRelations(zip, "xl/workbook.xml");
  /** Their names by their part. */
  const sheets = new Map<string, string>();
  let is1904 = false;
  for (const piece of readXml(source, time)) {
    if (piece.type !== "open") continue;
    if (piece.name === "workbookPr") {
      is1904 = /^(1|true)$/.test(getAttribute(piece.source, "date1904") ?? "");
    }
    if (piece.name !== "sheet") continue;
    const part = relations.get(getAttribute(piece.source, "r:id") ?? "");
    const name = getAttribute(piece.source, "name") ?? "Sheet";
    if (part && !sheets.has(part)) sheets.set(part, name);
  }
  const workbook: Workbook = {
    shared: readSharedTexts(zip.readText("xl/sharedStrings.xml"), time),
    dateStyles: readDateStyles(zip.readText("xl/styles.xml"), time),
    is1904,
  };
  const text = new TextBuilder();
  for (const [part, name] of sheets) {
    if (text.isFull) break;
    text.add(`\n\n## Sheet: ${name}\n`);
    addSheet(text, zip.readText(part), workbook, time);
  }
  return text.toString();
}
