const FENCED = /^([ \t]*```[^\n]*\n[\s\S]*?(?:\n[ \t]*```[ \t]*$|(?![\s\S])))/m;

function stripProse(markdown: string): string {
  return (
    markdown
      // Lines that only draw something: rules and the one below a table's head
      .replace(/^(?=[^\n]*(?:--|\*\*|__))[ \t|:*_-]+$/gm, "")
      .replace(/^[ \t]*\|.*$/gm, (row) => row.replace(/\|/g, " "))
      .replace(
        /^[ \t]*(?:>[ \t]?|#{1,6}[ \t]+|[-*+][ \t]+(?:\[[ x]\][ \t]+)?)+/gim,
        "",
      )
      .replace(/!?\[([^[\]\n]*)\]\([^()\n]*(?:\([^()\n]*\)[^()\n]*)*\)/g, "$1")
      .replace(/<(https?:\/\/[^>\s]+)>/g, "$1")
      .replace(/`([^`\n]+)`/g, "$1")
      .replace(/(\*\*|__|~~)(?=\S)(.{1,1000}?)(?<=\S)\1/g, "$2")
      .replace(
        /(?<![\p{L}\p{N}*_\\])([*_])(?=\S)([^*_\n]+)(?<=[^\s\\])\1(?![\p{L}\p{N}*_])/gu,
        "$2",
      )
      .replace(/\\([\\`*_{}[\]()#+.!|<>~-])/g, "$1")
  );
}

/** The words of a reply without the signs that format them. Code stays as it is. */
export function stripMarkdown(markdown: string): string {
  return markdown
    .split(FENCED)
    .map((piece, index) =>
      index % 2 === 0
        ? stripProse(piece)
        : piece.replace(/^[ \t]*```.*$/gm, ""),
    )
    .join("");
}
