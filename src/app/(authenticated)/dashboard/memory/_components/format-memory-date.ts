import moment from "moment";

/** When it was remembered, in days while that is easy to picture. */
export function formatMemoryDate(at: Date | string): string {
  const day = moment(at).startOf("day");
  const today = moment().startOf("day");
  const age = today.diff(day, "days");

  if (age <= 0) return "Today";
  if (age === 1) return "Yesterday";
  if (age <= 7) return `${age} days ago`;
  return day.format(day.isSame(today, "year") ? "D MMM" : "D MMM YYYY");
}
