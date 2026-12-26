import type { PrivateInput } from "./get-private-fields";

/** Both, since the page around a frame can reach for what is typed there. */
export function describeSite({ origin, within }: PrivateInput): string {
  const { host } = new URL(origin);
  if (!within) return host;
  return `${host} inside ${URL.canParse(within) ? new URL(within).host : within}`;
}

/** The one site that gets it all, or null if each field has to name its own. */
export function getOnlySite(inputs: PrivateInput[]): string | null {
  const [site, ...others] = new Set(inputs.map(describeSite));
  return site && others.length === 0 ? site : null;
}
