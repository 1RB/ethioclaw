import moment from "moment-timezone";

export function getGreeting(now: number, timezone: string, name: string) {
  const hour = moment.tz(now, timezone).hour();
  const part =
    hour >= 5 && hour < 12
      ? "Good morning"
      : hour >= 12 && hour < 18
        ? "Good afternoon"
        : "Good evening";
  const firstName = name.trim().split(/\s+/)[0];
  return firstName ? `${part}, ${firstName}` : part;
}

export function formatToday(now: number, timezone: string) {
  return moment.tz(now, timezone).format("dddd, MMMM D");
}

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

export function formatAgo(date: Date, now: number) {
  const then = moment(date);
  return then.isAfter(moment(now).subtract(1, "minute"))
    ? "just now"
    : then.from(moment(now));
}
