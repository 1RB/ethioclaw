/** Set once someone makes the sidebar small. */
export const SIDEBAR_SMALL_COOKIE = "ethioclaw-sidebar-small";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

/** A cookie, because the server decides on it before the first paint. */
export function saveSidebarSmall(isSmall: boolean) {
  document.cookie = `${SIDEBAR_SMALL_COOKIE}=${isSmall ? "1" : "0"}; path=/dashboard; max-age=${YEAR_SECONDS}; samesite=lax`;
}
