import moment from "moment";

/** "Today", "Yesterday" or "Mon 21 Dec", with the year once it is another one. */
export function formatDay(date: Date, now: number): string {
  const day = moment(date);
  if (day.isSame(moment(now), "day")) return "Today";
  if (day.isSame(moment(now).subtract(1, "day"), "day")) return "Yesterday";
  return day.format(
    day.isSame(moment(now), "year") ? "ddd D MMM" : "ddd D MMM YYYY",
  );
}

export function formatClock(date: Date): string {
  return moment(date).format("h:mm A");
}
