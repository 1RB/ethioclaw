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
