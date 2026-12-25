export const TIMEZONE_COOKIE = "ethioclaw-timezone";

const HOUR_SECONDS = 60 * 60;

/**
 * Tells the server the device's timezone for when it creates the assistant. Call
 * it before opening /dashboard after signing up or in. The server checks it.
 */
export function rememberTimezone(): void {
  // Not `moment.tz.guess()`: its zone data would weigh on the landing page.
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  if (!timeZone) return;
  document.cookie = `${TIMEZONE_COOKIE}=${timeZone}; path=/; max-age=${HOUR_SECONDS}; samesite=lax`;
}
