import moment from "moment-timezone";

/**
 * "UTC" is the database default, so it means nobody chose. Choosing UTC is saved
 * under its full name, which is the same zone but tells the two apart.
 */
const UNSET_TIMEZONE = "UTC";
export const CHOSEN_UTC = "Etc/UTC";

/** The device's timezone if the account never chose one and it would matter. */
export function getTimezoneOffer(
  saved: string,
  device: string | null,
): string | null {
  if (saved !== UNSET_TIMEZONE || !device) return null;
  const isUtc = /^(Etc\/)?(UTC|UCT|GMT|Universal|Zulu)$/.test(device);
  return isUtc || !moment.tz.zone(device) ? null : device;
}
