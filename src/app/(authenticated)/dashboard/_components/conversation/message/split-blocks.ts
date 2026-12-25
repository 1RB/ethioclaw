const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const LIST_ITEM = /^ {0,3}(?:[-*+]|\d{1,9}[.)])(?:\s|$)/;
const INDENTED = /^(?: {2,}|\t)/;

/**
 * Cuts Markdown at blank lines into pieces that render the same on their own, so
 * that while text streams in only the last piece is parsed again. Lists and code
 * blocks stay whole.
 */
export function splitBlocks(text: string): string[] {
  const blocks: string[] = [];
  let lines: string[] = [];
  let fence: string | null = null;
  let isInList = false;
  let isAfterBlank = false;

  for (const line of text.split("\n")) {
    const isBlank = line.trim() === "";
    if (fence === null && isAfterBlank && !isBlank) {
      const isItem = LIST_ITEM.test(line);
      if (!(isInList && (isItem || INDENTED.test(line)))) {
        blocks.push(lines.join("\n"));
        lines = [];
        isInList = false;
      }
    }
    const marker = FENCE.exec(line)?.[1];
    if (fence === null) {
      if (marker) fence = marker;
      else if (LIST_ITEM.test(line)) isInList = true;
    } else if (marker?.startsWith(fence) && line.trim() === marker) {
      fence = null;
    }
    lines.push(line);
    isAfterBlank = isBlank;
  }
  blocks.push(lines.join("\n"));
  return blocks.filter((block) => block.trim() !== "");
}
