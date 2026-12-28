const SINGLE_EMOJI = new RegExp("^\\p{RGI_Emoji}$", "v");
/** Asks for the coloured form of a character that also exists as text, such as ❤. */
const EMOJI_STYLE = "\uFE0F";

/** What a model wrote as one emoji in its usual form, or null if it is anything else. */
export function toEmoji(value: string): string | null {
  const text = value.trim();
  const bare = text.replaceAll(EMOJI_STYLE, "");
  return (
    [text, `${bare}${EMOJI_STYLE}`, bare].find((form) =>
      SINGLE_EMOJI.test(form),
    ) ?? null
  );
}
