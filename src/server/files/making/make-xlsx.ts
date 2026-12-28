import moment from "moment";
import { FileError } from "../file-error";
import { escapeXml } from "./escape-xml";
import type { Sheet, SheetCell } from "./sheet.schema";
import { writeZip } from "./zip-writer";

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const RELATIONS =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const SHEET = "application/vnd.openxmlformats-officedocument.spreadsheetml";

/** Numbers of the styles below. */
const BOLD = 1;
const DATE = 2;
const STYLES = `${XML}<styleSheet xmlns="${MAIN}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`;

/** The day before the first one a spreadsheet counts, with its leap year bug. */
const EPOCH = "1899-12-30";
/** Formulas that reach for something outside of the file. */
const REACHES_OUT =
  /\||\[|\b(?:WEBSERVICE|IMPORT\w*|DDE|CALL|REGISTER(?:\.ID)?)\s*\(/i;

const MIN_WIDTH = 9;
const MAX_WIDTH = 60;

function toColumn(index: number): string {
  let name = "";
  for (let left = index + 1; left > 0; left = Math.floor((left - 1) / 26)) {
    name = String.fromCharCode(65 + ((left - 1) % 26)) + name;
  }
  return name;
}

function toDay(text: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const day = moment.utc(text, "YYYY-MM-DD", true);
  if (!day.isValid() || day.year() < 1901) return null;
  return day.diff(moment.utc(EPOCH, "YYYY-MM-DD"), "days");
}

function toCell(cell: SheetCell, place: string, isHeader: boolean): string {
  const style = isHeader ? ` s="${BOLD}"` : "";
  if (cell === null || cell === "") return "";
  if (typeof cell === "object") {
    const formula = cell.formula.replace(/^=/, "");
    if (REACHES_OUT.test(formula)) {
      throw new FileError(
        `The formula in ${place} reaches outside of the file, which isn't possible here.`,
      );
    }
    return `<c r="${place}"${style}><f>${escapeXml(formula)}</f></c>`;
  }
  if (typeof cell === "number")
    return `<c r="${place}"${style}><v>${cell}</v></c>`;
  if (typeof cell === "boolean") {
    return `<c r="${place}"${style} t="b"><v>${cell ? 1 : 0}</v></c>`;
  }
  const day = isHeader ? null : toDay(cell);
  if (day !== null) return `<c r="${place}" s="${DATE}"><v>${day}</v></c>`;
  return `<c r="${place}"${style} t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`;
}

function getWidth(cell: SheetCell | undefined): number {
  if (cell === null || cell === undefined || typeof cell === "object") return 0;
  return (
    Math.max(
      ...String(cell)
        .split("\n")
        .map((line) => line.length),
    ) + 2
  );
}

function toSheet({ rows }: Sheet): string {
  const count = rows.reduce((most, row) => Math.max(most, row.length), 0);
  const widths = Array.from({ length: count }, (_, column) =>
    rows.reduce(
      (width, row) =>
        Math.min(MAX_WIDTH, Math.max(width, getWidth(row[column]))),
      MIN_WIDTH,
    ),
  );
  const columns = widths
    .map(
      (width, index) =>
        `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`,
    )
    .join("");
  const lines = rows
    .map(
      (row, index) =>
        `<row r="${index + 1}">${row
          .map((cell, column) =>
            toCell(cell, `${toColumn(column)}${index + 1}`, index === 0),
          )
          .join("")}</row>`,
    )
    .join("");
  // The names of the columns stay in sight.
  const view =
    rows.length > 1
      ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
      : "";
  return `${XML}<worksheet xmlns="${MAIN}">${view}${columns && `<cols>${columns}</cols>`}<sheetData>${lines}</sheetData></worksheet>`;
}

/** Tabs can't share a name, and some characters aren't allowed in one. */
function toNames(sheets: Sheet[]): string[] {
  const names: string[] = [];
  for (const [index, { name }] of sheets.entries()) {
    const clean =
      name
        .replace(/[[\]:*?/\\]/g, " ")
        .replace(/^'+|'+$/g, "")
        .trim()
        .slice(0, 27) || `Sheet ${index + 1}`;
    const isTaken = names.some(
      (other) => other.toLowerCase() === clean.toLowerCase(),
    );
    names.push(isTaken ? `${clean} ${index + 1}` : clean);
  }
  return names;
}

/** Makes an Excel workbook. */
export function makeXlsx(sheets: Sheet[]): Buffer {
  const names = toNames(sheets);
  const each = (toText: (number: number, name: string) => string) =>
    names.map((name, index) => toText(index + 1, name)).join("");
  return writeZip([
    {
      name: "[Content_Types].xml",
      text: `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${SHEET}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${SHEET}.styles+xml"/>${each((number) => `<Override PartName="/xl/worksheets/sheet${number}.xml" ContentType="${SHEET}.worksheet+xml"/>`)}</Types>`,
    },
    {
      name: "_rels/.rels",
      text: `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${RELATIONS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: "xl/workbook.xml",
      text: `${XML}<workbook xmlns="${MAIN}" xmlns:r="${RELATIONS}"><sheets>${each((number, name) => `<sheet name="${escapeXml(name)}" sheetId="${number}" r:id="rId${number}"/>`)}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      text: `${XML}<Relationships xmlns="${PACKAGE}/relationships">${each((number) => `<Relationship Id="rId${number}" Type="${RELATIONS}/worksheet" Target="worksheets/sheet${number}.xml"/>`)}<Relationship Id="styles" Type="${RELATIONS}/styles" Target="styles.xml"/></Relationships>`,
    },
    { name: "xl/styles.xml", text: STYLES },
    ...sheets.map((sheet, index) => ({
      name: `xl/worksheets/sheet${index + 1}.xml`,
      text: toSheet(sheet),
    })),
  ]);
}
