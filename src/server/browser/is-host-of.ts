/**
 * Whether a host is this page's own, or one below it. Below many domains strangers
 * have names of their own, and no list knows them all, so what is above or beside
 * it doesn't count.
 */
export function isHostOf(host: string, pageHost: string): boolean {
  // Everywhere the same site as the name without it.
  const own = pageHost.toLowerCase().replace(/^www\.(?=.+\.)/, "");
  const other = host.toLowerCase();
  return own.includes(".") && (other === own || other.endsWith(`.${own}`));
}
