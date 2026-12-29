/** A host as people know it, so that a site isn't taken for two. */
export function getSiteName(host: string): string {
  return host.replace(/^www\./, "");
}
