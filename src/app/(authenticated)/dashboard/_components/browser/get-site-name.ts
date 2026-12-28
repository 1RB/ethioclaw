/** Such as "example.com", or null for a page of no site. */
export function getSiteName(url: string | null | undefined): string | null {
  if (!url || !URL.canParse(url)) return null;
  const { protocol, host } = new URL(url);
  // The browser's own page for an address that it can't reach
  if (!/^https?:$/.test(protocol)) return null;
  return host.replace(/^www\./, "") || null;
}
