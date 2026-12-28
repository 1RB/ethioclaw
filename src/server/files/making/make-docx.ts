import {
  CONTENT_TYPES,
  PACKAGE_RELATIONS,
  STYLES,
  toDocument,
  toNumbering,
  XML,
  type DocxList,
} from "./docx-parts";
import { escapeXml } from "./escape-xml";
import type { TextRun } from "./parse-inline";
import { parseMarkdown, type MarkdownBlock } from "./parse-markdown";
import { writeZip } from "./zip-writer";

const RELATIONS =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
/** Of the page without its margins, in twentieths of a point. */
const PAGE_WIDTH = 9_306;

function toText(text: string): string {
  return text
    .split("\n")
    .map((line) => `<w:t xml:space="preserve">${escapeXml(line)}</w:t>`)
    .join("<w:br/>");
}

function toRun(run: TextRun): string {
  const style = [
    run.link && '<w:rStyle w:val="Hyperlink"/>',
    run.isCode &&
      '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>',
    run.isBold && "<w:b/>",
    run.isItalic && "<w:i/>",
    run.isStruck && "<w:strike/>",
  ].filter(Boolean);
  return `<w:r>${style.length > 0 ? `<w:rPr>${style.join("")}</w:rPr>` : ""}${toText(run.text)}</w:r>`;
}

/** Makes a Word document of simple markdown. */
export function makeDocx(markdown: string): Buffer {
  const links: string[] = [];
  const lists: DocxList[] = [];
  const numbers = new Map<string, number>();

  const toRuns = (runs: TextRun[]) =>
    runs
      .map((run) => {
        if (!run.link) return toRun(run);
        links.push(run.link);
        return `<w:hyperlink r:id="link${links.length}">${toRun(run)}</w:hyperlink>`;
      })
      .join("");
  const toParagraph = (runs: TextRun[], style = "") =>
    `<w:p>${style && `<w:pPr>${style}</w:pPr>`}${toRuns(runs)}</w:p>`;
  const toStyle = (name: string) => `<w:pStyle w:val="${name}"/>`;

  const toBlock = (block: MarkdownBlock): string => {
    switch (block.type) {
      case "heading":
        return toParagraph(block.runs, toStyle(`Heading${block.level}`));
      case "paragraph":
        return toParagraph(block.runs);
      case "quote":
        return toParagraph(block.runs, toStyle("Quote"));
      case "code":
        return `${block.lines
          .map((text) => toParagraph([{ text }], toStyle("Code")))
          .join("")}<w:p/>`;
      case "line":
        return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="BBBBBB"/></w:pBdr></w:pPr></w:p>';
      case "pageBreak":
        return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      case "item": {
        const { isNumbered, list, start, depth } = block;
        const key = `${list} ${isNumbered}`;
        const number = numbers.get(key) ?? lists.push({ isNumbered, start });
        numbers.set(key, number);
        return toParagraph(
          block.runs,
          `${toStyle("ListParagraph")}<w:numPr><w:ilvl w:val="${depth}"/><w:numId w:val="${number}"/></w:numPr>`,
        );
      }
      case "table": {
        const columns = Math.max(1, block.rows[0]?.length ?? 1);
        const width = Math.floor(PAGE_WIDTH / columns);
        const border = ["top", "left", "bottom", "right", "insideH", "insideV"]
          .map(
            (side) =>
              `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>`,
          )
          .join("");
        const rows = block.rows.map((cells, index) => {
          const isHeader = index === 0;
          const inner = cells.map((runs) => {
            const shown = isHeader
              ? runs.map((run) => ({ ...run, isBold: true }))
              : runs;
            return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="F3F3F3"/>' : ""}</w:tcPr>${toParagraph(shown, '<w:spacing w:before="60" w:after="60"/>')}</w:tc>`;
          });
          return `<w:tr>${isHeader ? "<w:trPr><w:tblHeader/></w:trPr>" : ""}${inner.join("")}</w:tr>`;
        });
        return `<w:tbl><w:tblPr><w:tblW w:w="${width * columns}" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${width}"/>`.repeat(columns)}</w:tblGrid>${rows.join("")}</w:tbl><w:p/>`;
      }
    }
  };

  const body = parseMarkdown(markdown).map(toBlock).join("");
  const relations = [
    `<Relationship Id="styles" Type="${RELATIONS}/styles" Target="styles.xml"/>`,
    `<Relationship Id="numbering" Type="${RELATIONS}/numbering" Target="numbering.xml"/>`,
    ...links.map(
      (link, index) =>
        `<Relationship Id="link${index + 1}" Type="${RELATIONS}/hyperlink" Target="${escapeXml(link)}" TargetMode="External"/>`,
    ),
  ].join("");
  return writeZip([
    { name: "[Content_Types].xml", text: CONTENT_TYPES },
    { name: "_rels/.rels", text: PACKAGE_RELATIONS },
    { name: "word/document.xml", text: toDocument(body) },
    { name: "word/styles.xml", text: STYLES },
    { name: "word/numbering.xml", text: toNumbering(lists) },
    {
      name: "word/_rels/document.xml.rels",
      text: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relations}</Relationships>`,
    },
  ]);
}
