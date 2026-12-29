const MARKER = /^ {0,3}> ?/;
const QUOTED = /^(?:"([^"]+)"|“([^“”]+)”)$/;
/** Shorter than this it is a name or a title, not something to send. */
const MIN_LENGTH = 16;

/** The words of a Markdown quote, without what makes them one. */
function readBlockquote(block: string): string | null {
  const lines = block.trimEnd().split("\n");
  return lines.every((line) => MARKER.test(line))
    ? lines
        .map((line) => line.replace(MARKER, "").trimEnd())
        .join("\n")
        .trim()
    : null;
}

/** The words to send, if a block is nothing but a quote. The model is told to write drafts so. */
export function getDraft(block: string): string | null {
  const quote = readBlockquote(block);
  const match = QUOTED.exec(quote ?? block.trim());
  const draft = (match?.[1] ?? match?.[2] ?? quote)?.trim();
  return draft && draft.length >= MIN_LENGTH ? draft : null;
}
