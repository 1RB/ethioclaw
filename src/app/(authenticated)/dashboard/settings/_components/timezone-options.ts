import moment from "moment-timezone";

const REGIONS = [
  "Africa",
  "America",
  "Antarctica",
  "Asia",
  "Atlantic",
  "Australia",
  "Europe",
  "Indian",
  "Pacific",
];

export function formatTimezone(timezone: string): string {
  return `${timezone.replace(/_/g, " ")} (UTC${moment.tz(timezone).format("Z")})`;
}

export const TIMEZONE_GROUPS = REGIONS.map((region) => ({
  region,
  timezones: moment.tz
    .names()
    .filter((name) => name.startsWith(`${region}/`))
    .map((name) => ({
      value: name,
      label: formatTimezone(name).slice(region.length + 1),
    })),
}));
