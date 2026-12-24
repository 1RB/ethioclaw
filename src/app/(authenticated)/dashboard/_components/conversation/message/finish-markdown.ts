/** A line that is only the start of some markup, such as "-", "1." or "**". */
const LONE_MARKUP = /(?:^|\n)[ \t]*(?:[-*+_=#>|~`]+|\d{1,9}[.)]?)[ \t]*$/;

function countOf(text: string, mark: string): number {
  return text.split(mark).length - 1;
}

/**
 * Makes text that is still arriving presentable: markup that has only begun is
 * left out, and bold or code that isn't closed yet is closed.
 */
export function finishMarkdown(text: string): string {
  if (countOf(text, "```") % 2 === 1) return text;
  const shown = text
    .replace(LONE_MARKUP, "")
    .replace(/\*+$/, (stars) =>
      countOf(text, "**") % 2 === 0 && stars.length === 2 ? stars : "",
    );
  const lastBreak = shown.lastIndexOf("\n\n");
  const paragraph = shown.slice(lastBreak + 1);
  if (countOf(paragraph, "`") % 2 === 1) return `${shown}\``;
  if (countOf(paragraph, "**") % 2 === 1) return `${shown.trimEnd()}**`;
  return shown;
}
