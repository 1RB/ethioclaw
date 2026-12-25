const QUOTED = /^(?:"([^"]+)"|“([^“”]+)”)$/;
/** Shorter than this it is a name or a title, not something to send. */
const MIN_LENGTH = 16;

/** The words to send, if a paragraph is nothing but a quote. The model is told to write drafts so. */
export function getDraft(paragraph: string): string | null {
  const match = QUOTED.exec(paragraph.trim());
  const draft = (match?.[1] ?? match?.[2])?.trim();
  return draft && draft.length >= MIN_LENGTH ? draft : null;
}
