/** Set once someone closes the side pane, so that wide screens keep it closed. */
export const INFO_CLOSED_COOKIE = "ethioclaw-info-closed";
/** Set once someone makes the sidebar small. */
export const SIDEBAR_SMALL_COOKIE = "ethioclaw-sidebar-small";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Cookies, because the server decides on them before the first paint. */
export function saveShellPreference(
  name: typeof INFO_CLOSED_COOKIE | typeof SIDEBAR_SMALL_COOKIE,
  isSet: boolean,
) {
  document.cookie = `${name}=${isSet ? "1" : "0"}; path=/dashboard; max-age=${YEAR_SECONDS}; samesite=lax`;
}
