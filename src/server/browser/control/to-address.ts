/** What someone means who types this into the address line of a browser. */
export function toAddress(typed: string): string {
  const text = typed.trim();
  if (/^https?:\/\//i.test(text) && URL.canParse(text)) return text;
  const isHost = /^[^\s/]+\.[^\s/.]{2,}(\/\S*)?$/.test(text);
  if (isHost && URL.canParse(`https://${text}`)) return `https://${text}`;
  return `https://www.google.com/search?${new URLSearchParams({ q: text }).toString()}`;
}
