/** Set once someone closes the side pane, so that wide screens keep it closed. */
export const INFO_CLOSED_COOKIE = "ethioclaw-info-closed";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

/** A cookie, because the server decides on it before the first paint. */
export function saveInfoClosed(isClosed: boolean) {
  document.cookie = `${INFO_CLOSED_COOKIE}=${isClosed ? "1" : "0"}; path=/dashboard; max-age=${YEAR_SECONDS}; samesite=lax`;
}
