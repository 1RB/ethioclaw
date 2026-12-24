import type { ThreadPart } from "./thread-message";

export interface Bubble {
  /** "<segment>.<bubble>", as in `bubbleKey`. */
  key: string;
  /** Position in `parts` of the first text part it came from. */
  partIndex: number;
  /** "wide" holds a heading, table, code block, quote or rule and what follows. */
  kind: "text" | "wide";
  text: string;
}

const MAX_BUBBLES = 3;

const LIST_ITEM = /^ {0,3}(?:[-*+]|\d{1,9}[.)])(?:\s|$)/;
const LIST_MARKER = /^\s*(?:[-*+]|\d{1,9}[.)])\s+/;
const LIST_CONTINUATION = /^(?: {2,}|\t)/;
/** At the very end of the text this may still turn into "1. ". */
const UNFINISHED_NUMBER = /^ {0,3}\d{1,9}$/;

const HEADING = /^ {0,3}#{1,6}(?:\s|$)/;
const FENCE = /^ {0,3}(?:`{3,}[^`]*|~{3,}.*)$/;
const QUOTE = /^ {0,3}>/;
const RULE = /^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const UNDERLINE = /^ {0,3}(?:-{3,}|={3,})[ \t]*$/;
const TABLE_DIVIDER =
  /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

/** Unlike the others, these can't turn into plain text as the line goes on. */
const SETTLED_START = /^ {0,3}(?:>|#{1,6}\s)/;

/** Models sometimes repeat a whole tool result as text. It isn't shown. */
const ECHO_START = /Used[ \t]+\w+:[ \t]*\{/;
const ECHO_MIN_LENGTH = 200;

function isWideStart(line: string): boolean {
  return (
    HEADING.test(line) ||
    FENCE.test(line) ||
    QUOTE.test(line) ||
    RULE.test(line)
  );
}

function countCells(row: string): number {
  return row
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|").length;
}

function isTableStart(header: string, divider: string | undefined): boolean {
  return (
    header.includes("|") &&
    divider?.includes("|") === true &&
    TABLE_DIVIDER.test(divider) &&
    countCells(header) === countCells(divider)
  );
}

interface Piece {
  start: number;
  kind: Bubble["kind"];
}

/**
 * Where each bubble of one segment starts. It never looks further back than the
 * piece it is in, so text that arrives later can't change an earlier one.
 */
function findPieces(text: string): Piece[] {
  const lines = text.split("\n");
  const last = lines.length - 1;
  const pieces: Piece[] = [];
  let isAfterBlank = true;
  let isInList = false;
  let offset = 0;

  for (const [i, line] of lines.entries()) {
    const start = offset;
    offset += line.length + 1;
    if (line.trim() === "") {
      isAfterBlank = true;
      continue;
    }

    const current = pieces[pieces.length - 1];
    const isContinued = isInList && LIST_CONTINUATION.test(line);
    const isRule = RULE.test(line);
    // Directly below a paragraph, a line only starts a piece once it's certain.
    const canStartHere = !current || isAfterBlank;
    const isItem = LIST_ITEM.test(line) && !isRule;

    if (current && (isContinued || isItem)) {
      const content = line.trimStart().replace(LIST_MARKER, "");
      if (isWideStart(content) || isTableStart(content, lines[i + 1]?.trim())) {
        current.kind = "wide";
        return pieces;
      }
    } else if (current && !isAfterBlank && !isInList && UNDERLINE.test(line)) {
      current.kind = "wide";
      return pieces;
    } else if (
      (isWideStart(line) &&
        (canStartHere || i < last || SETTLED_START.test(line))) ||
      (isTableStart(line, lines[i + 1]) && (canStartHere || i + 1 < last))
    ) {
      if (current && pieces.length === MAX_BUBBLES) current.kind = "wide";
      else pieces.push({ start, kind: "wide" });
      return pieces;
    } else {
      const isUnfinished = i === last && UNFINISHED_NUMBER.test(line);
      if (
        (!current || (isAfterBlank && !isUnfinished)) &&
        pieces.length < MAX_BUBBLES
      ) {
        pieces.push({ start, kind: "text" });
      }
      if (isAfterBlank) isInList = false;
    }

    if (isItem) isInList = true;
    isAfterBlank = false;
  }
  return pieces;
}

/** `splitEnd` is where splitting stops, since a tool result can hold anything. */
function withoutEcho(text: string): { text: string; splitEnd: number } {
  const start = text.search(ECHO_START);
  if (start === -1) return { text, splitEnd: text.length };
  if (text.length - start >= ECHO_MIN_LENGTH) {
    return { text: text.slice(0, start), splitEnd: start };
  }
  const lineEnd = text.indexOf("\n", start);
  return { text, splitEnd: lineEnd === -1 ? text.length : lineEnd };
}

interface Segment {
  text: string;
  /** Where each text part begins in `text`. */
  parts: Array<{ start: number; index: number }>;
}

function joinSegments(parts: ThreadPart[]): Segment[] {
  const segments: Segment[] = [];
  let open: Segment | null = null;

  for (const [index, part] of parts.entries()) {
    if (part.type === "dynamic-tool" || part.type === "connect_card") {
      open = null;
    } else if (part.type === "text" && part.text.trim() !== "") {
      if (open) {
        open.parts.push({ start: open.text.length + 2, index });
        open.text += `\n\n${part.text}`;
      } else {
        open = { text: part.text, parts: [{ start: 0, index }] };
        segments.push(open);
      }
    }
  }
  return segments;
}

/**
 * Splits the text of a reply into the bubbles it is shown as. Neighbouring text
 * parts are one segment, and any tool call or card between them starts the next. Both
 * the client and the server use it, so a key means the same bubble everywhere.
 * While text is growing, only the last bubble changes.
 */
export function splitBubbles(parts: ThreadPart[]): Bubble[] {
  return joinSegments(parts).flatMap((segment, segmentIndex) => {
    const { text, splitEnd } = withoutEcho(segment.text);
    const pieces = findPieces(text.slice(0, splitEnd));

    return pieces.flatMap(({ start, kind }, i): Bubble[] => {
      const content = text.slice(start, pieces[i + 1]?.start).trimEnd();
      if (content === "") return [];
      return [
        {
          key: `${segmentIndex}.${i}`,
          partIndex:
            segment.parts.filter((part) => part.start <= start).pop()?.index ??
            0,
          kind,
          text: content,
        },
      ];
    });
  });
}
