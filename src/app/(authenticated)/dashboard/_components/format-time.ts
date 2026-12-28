import moment from "moment-timezone";

export function isToday(date: Date, now: number, timezone: string) {
  return moment.tz(date, timezone).isSame(moment.tz(now, timezone), "day");
}

export function formatDayAndTime(date: Date, now: number, timezone: string) {
  return moment.tz(date, timezone).calendar(moment.tz(now, timezone), {
    sameDay: "[today at] h:mm A",
    nextDay: "[tomorrow at] h:mm A",
    nextWeek: "dddd [at] h:mm A",
    lastDay: "[yesterday at] h:mm A",
    lastWeek: "dddd, MMMM D [at] h:mm A",
    sameElse: "MMMM D, YYYY [at] h:mm A",
  });
}

/** Only the day, in as few words as it takes: "Tomorrow", "Tue", "4 Jan". */
export function formatDay(date: Date, now: number, timezone: string) {
  return moment.tz(date, timezone).calendar(moment.tz(now, timezone), {
    sameDay: "[Today]",
    nextDay: "[Tomorrow]",
    nextWeek: "ddd",
    lastDay: "[Yesterday]",
    lastWeek: "ddd D MMM",
    sameElse: "D MMM",
  });
}

export function formatAgo(date: Date, now: number) {
  const then = moment(date);
  return then.isAfter(moment(now).subtract(1, "minute"))
    ? "just now"
    : then.from(moment(now));
}
