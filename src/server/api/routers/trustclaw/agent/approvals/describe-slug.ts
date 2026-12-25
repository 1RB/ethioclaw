/** GMAIL_SEND_EMAIL → "Gmail: send email" */
export function describeSlug(slug: string): string {
  if (slug.endsWith("REMOTE_WORKBENCH") || slug.endsWith("REMOTE_BASH_TOOL")) {
    return "Run code in the sandbox";
  }
  const [toolkit = "", ...rest] = slug.toLowerCase().split("_");
  const app = toolkit.charAt(0).toUpperCase() + toolkit.slice(1);
  return rest.length > 0 ? `${app}: ${rest.join(" ")}` : app;
}
