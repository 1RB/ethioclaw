import moment from "moment";

export function formatExactTime(date: Date): string {
  return moment(date).calendar(null, {
    sameDay: "[Today,] h:mm A",
    lastDay: "[Yesterday,] h:mm A",
    lastWeek: "dddd, h:mm A",
    nextDay: "ddd D MMM, h:mm A",
    nextWeek: "ddd D MMM, h:mm A",
    sameElse: "ddd D MMM YYYY, h:mm A",
  });
}
