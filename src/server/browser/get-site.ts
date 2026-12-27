/** Below these of a country, everyone registers a name of their own. */
const SHARED_SECOND =
  /^(ac|co|com|edu|firm|gen|go|gob|gouv|gov|id|info|ltd|me|mil|name|ne|net|nom|or|org|plc|sch)$/;

/** Hosts whose customers get a name below theirs. */
const SHARED_HOSTS = [
  "appspot.com",
  "azurewebsites.net",
  "blogspot.com",
  "cloudfront.net",
  "firebaseapp.com",
  "fly.dev",
  "github.io",
  "gitlab.io",
  "herokuapp.com",
  "myshopify.com",
  "netlify.app",
  "onrender.com",
  "pages.dev",
  "vercel.app",
  "web.app",
  "workers.dev",
];

/**
 * The site a host belongs to, such as "example.com" for "accounts.example.com".
 * Good enough to sort by. Never use it to decide who may get something private.
 */
export function getSite(host: string): string {
  const name = host.replace(/^\./, "").replace(/:\d+$/, "").toLowerCase();
  if (/^[\d.]+$|^\[/.test(name)) return name;
  const labels = name.split(".");
  const second = labels.at(-2) ?? "";
  const isShared =
    (labels.at(-1)?.length === 2 && SHARED_SECOND.test(second)) ||
    SHARED_HOSTS.includes(labels.slice(-2).join("."));
  return labels.slice(isShared ? -3 : -2).join(".");
}

/** Null for what isn't a web address. */
export function getSiteOfUrl(address: string): string | null {
  if (!URL.canParse(address)) return null;
  const { protocol, hostname } = new URL(address);
  return /^https?:$/.test(protocol) ? getSite(hostname) : null;
}
