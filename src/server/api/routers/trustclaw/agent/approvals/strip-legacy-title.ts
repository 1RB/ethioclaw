import { buildTitle } from "./build-title";

const LEGACY_MAX_CHARS = 300;

/** Frozen: this is how names were written into the titles of older rows. */
function getLegacyName(slug: string): string {
  if (slug.endsWith("REMOTE_WORKBENCH") || slug.endsWith("REMOTE_BASH_TOOL")) {
    return "Run code in the sandbox";
  }
  const [toolkit = "", ...rest] = slug.toLowerCase().split("_");
  const app = toolkit.charAt(0).toUpperCase() + toolkit.slice(1);
  return rest.length > 0 ? `${app}: ${rest.join(" ")}` : app;
}

/**
 * Titles used to start with the app and the action, as in "Gmail: send email:
 * Email Sara". Older rows still do, so apply this to every title that is read.
 */
export function stripLegacyTitle(title: string, slugs: string[]): string {
  const names = [...new Set(slugs.map(getLegacyName))].join(" + ");
  if (!names) return title;
  if (title === names.slice(0, LEGACY_MAX_CHARS)) return buildTitle(slugs, {});
  return title.startsWith(`${names}: `)
    ? buildTitle(slugs, { thought: title.slice(names.length + 2) })
    : title;
}
