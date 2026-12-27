import { parseInline, type TextRun } from "./parse-inline";

export type MarkdownBlock =
  | { type: "heading"; level: number; runs: TextRun[] }
  | { type: "paragraph" | "quote"; runs: TextRun[] }
  | {
      type: "item";
      isNumbered: boolean;
      depth: number;
      /** Items of the same list have the same number. */
      list: number;
      start: number;
      runs: TextRun[];
    }
  | { type: "code"; lines: string[] }
  | { type: "table"; rows: TextRun[][][] }
  | { type: "line" }
  | { type: "pageBreak" };

const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*$/;
const ITEM = /^(\s*)(?:([-*+])|(\d{1,9})[.)])\s+(.*)$/;
const LINE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const FENCE = /^\s*(```+|~~~+)/;
const QUOTE = /^ {0,3}>\s?(.*)$/;
const DIVIDER = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;
const PAGE_BREAK = /^\s*(?:\\pagebreak|<!--\s*pagebreak\s*-->)\s*$/i;
const MAX_DEPTH = 4;

function toCells(line: string): string[] {
  const inner = line
    .trim()
    .replace(/^\|/, "")
    .replace(/(?<!\\)\|$/, "");
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim());
}

/** Reads the simple markdown that the assistant writes for a document. */
export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let list = 0;
  let isInList = false;
  let isNumbered = false;
  let at = 0;

  const isPlain = (line: string | undefined): line is string =>
    line !== undefined &&
    line.trim() !== "" &&
    ![HEADING, ITEM, LINE, FENCE, QUOTE, PAGE_BREAK].some((rule) =>
      rule.test(line),
    );
  /** The lines that belong to the one at `at`, which ends up behind them. */
  const takeText = (first: string) => {
    let text = first.trimEnd();
    for (at++; isPlain(lines[at]); at++) {
      const isBroken = / {2}$|\\$/.test(lines[at - 1] ?? "");
      text = `${text.replace(/\\$/, "")}${isBroken ? "\n" : " "}${lines[at]!.trim()}`;
    }
    return parseInline(text);
  };

  while (at < lines.length) {
    const line = lines[at]!;
    if (!line.trim()) {
      at++;
      continue;
    }
    const item = LINE.test(line) ? null : ITEM.exec(line);
    if (item) {
      const [, indent = "", , number, text = ""] = item;
      const depth = Math.min(
        MAX_DEPTH,
        Math.floor(indent.replaceAll("\t", "    ").length / 2),
      );
      const isOther = depth === 0 && isNumbered !== (number !== undefined);
      if (!isInList || isOther) list++;
      if (depth === 0) isNumbered = number !== undefined;
      isInList = true;
      blocks.push({
        type: "item",
        isNumbered: number !== undefined,
        depth,
        list,
        start: Number(number ?? 1),
        runs: takeText(text),
      });
      continue;
    }
    isInList = false;

    const fence = FENCE.exec(line)?.[1];
    if (fence) {
      const code: string[] = [];
      for (at++; at < lines.length; at++) {
        if (lines[at]!.trim().startsWith(fence)) break;
        code.push(lines[at]!);
      }
      at++;
      blocks.push({ type: "code", lines: code });
      continue;
    }
    if (PAGE_BREAK.test(line)) {
      blocks.push({ type: "pageBreak" });
      at++;
      continue;
    }
    if (LINE.test(line)) {
      blocks.push({ type: "line" });
      at++;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      const [, marks = "#", text = ""] = heading;
      blocks.push({
        type: "heading",
        level: marks.length,
        runs: parseInline(text),
      });
      at++;
      continue;
    }
    if (QUOTE.test(line)) {
      const quoted: string[] = [];
      for (; at < lines.length; at++) {
        const text = QUOTE.exec(lines[at]!)?.[1];
        if (text === undefined) break;
        quoted.push(text.trim());
      }
      for (const text of quoted.join("\n").split(/\n{2,}/)) {
        if (text) blocks.push({ type: "quote", runs: parseInline(text) });
      }
      continue;
    }
    if (line.includes("|") && DIVIDER.test(lines[at + 1] ?? "")) {
      const header = toCells(line);
      const rows = [header];
      for (at += 2; lines[at]?.includes("|"); at++) {
        rows.push(toCells(lines[at]!));
      }
      blocks.push({
        type: "table",
        rows: rows.map((cells) =>
          header.map((_, column) => parseInline(cells[column] ?? "")),
        ),
      });
      continue;
    }
    blocks.push({ type: "paragraph", runs: takeText(line) });
  }
  return blocks;
}
