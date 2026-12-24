import moment from "moment";

export function formatHitDate(at: Date): string {
  return moment(at).calendar(null, {
    sameDay: "h:mm A",
    lastDay: "[Yesterday]",
    lastWeek: "ddd D MMM",
    nextDay: "ddd D MMM",
    nextWeek: "ddd D MMM",
    sameElse: moment(at).isSame(moment(), "year") ? "ddd D MMM" : "D MMM YYYY",
  });
}
