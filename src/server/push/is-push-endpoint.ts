const HOSTS = ["fcm.googleapis.com"];
const HOST_SUFFIXES = [
  ".push.apple.com",
  ".push.services.mozilla.com",
  ".notify.windows.com",
];

/**
 * Whether a URL belongs to a browser's push service. The server posts to it, so
 * anything else would let a user aim our requests at a host of their choosing.
 */
export function isPushEndpoint(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname, port, username, password } = new URL(value);
  return (
    protocol === "https:" &&
    port === "" &&
    username === "" &&
    password === "" &&
    (HOSTS.includes(hostname) ||
      HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix)))
  );
}
