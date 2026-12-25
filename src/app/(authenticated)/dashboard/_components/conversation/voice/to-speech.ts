// Chrome cuts off utterances that run past about 15 seconds.
const MAX_CHUNK = 200;

/** Our name, but not where it is part of an address. */
const NAME = /(?<![\p{L}\p{N}@./-])claw\.et(?![\p{L}\p{N}/-])/giu;

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?(```|$)/g, "\n")
    .replace(/^\s*\|?[\s:|-]*-{3,}[\s:|-]*$/gm, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+])\s+/gm, "")
    .replace(/^\s*\[[ x]\]\s+/gim, "")
    .replace(/\|/g, " ")
    .replace(/(\*\*|__|~~|`)/g, "")
    .replace(
      /(^|[^\p{L}\p{N}])[*_](\S(?:[^*_\n]*\S)?)[*_](?![\p{L}\p{N}])/gu,
      "$1$2",
    )
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

export function toSpeechChunks(markdown: string): string[] {
  const chunks: string[] = [];
  const pieces = stripMarkdown(markdown)
    .replace(NAME, "claw it")
    .split(/(?<=[.!?。።])\s+|\n/u)
    .flatMap(
      (sentence) =>
        sentence.match(new RegExp(`.{1,${MAX_CHUNK}}(?:\\s|$)|\\S+`, "gu")) ??
        [],
    );

  for (const piece of pieces) {
    const text = piece.trim();
    if (!text) continue;
    const last = chunks[chunks.length - 1];
    if (last && last.length + text.length < MAX_CHUNK) {
      const joiner = /[\p{L}\p{N}]$/u.test(last) ? ". " : " ";
      chunks[chunks.length - 1] = last + joiner + text;
    } else {
      chunks.push(text);
    }
  }
  return chunks;
}
