import moment from "moment-timezone";
import { ianaTimezone } from "./updateSettings.schema";

/** The proper name of a time zone, or null if there is none like it. */
export function findTimezone(name: string | null): string | null {
  // First the schema: moment throws for names such as "constructor".
  if (name === null || !ianaTimezone.safeParse(name).success) return null;
  return moment.tz.zone(name)?.name ?? null;
}
