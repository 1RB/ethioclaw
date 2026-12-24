const TWO_WORD_TOOLKITS = new Set([
  "microsoft_teams",
  "one_drive",
  "google_maps",
  "google_analytics",
  "share_point",
]);

export interface SplitSlug {
  /** Lower case, such as "gmail" or "one_drive" */
  toolkit: string;
  /** Lower case words, such as ["send", "email"] */
  action: string[];
  isCode: boolean;
}

/** GMAIL_SEND_EMAIL → gmail + send, email */
export function splitSlug(slug: string): SplitSlug {
  const words = slug.toLowerCase().split("_").filter(Boolean);
  const length = TWO_WORD_TOOLKITS.has(words.slice(0, 2).join("_")) ? 2 : 1;
  return {
    toolkit: words.slice(0, length).join("_"),
    action: words.slice(length),
    isCode: /REMOTE_(WORKBENCH|BASH_TOOL)$/i.test(slug),
  };
}
