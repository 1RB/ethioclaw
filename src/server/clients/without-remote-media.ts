const MEDIA_TAG =
  /<(?=\/?(?:img|picture|source|video|audio|iframe|embed|object|tg-document)\b)/gi;

/**
 * Telegram fetches the media a message names, and an address can carry what the
 * assistant read. So images become links and tags are shown as they are written.
 */
export function withoutRemoteMedia(markdown: string): string {
  const text = markdown.replace(MEDIA_TAG, "< ");
  // `[x]: address` can turn any `![x]` into an image, wherever it stands.
  const hasDefinitions = text.includes("]:");
  return text
    .split(/(\n[ \t]*\n)/)
    .map((paragraph) =>
      hasDefinitions || /\][([]/.test(paragraph)
        ? paragraph
            .replace(/\\?!+\[\](?=[([])/g, "[Open image]")
            .replace(/\\?!+(?=\[)/g, "")
        : paragraph,
    )
    .join("");
}
