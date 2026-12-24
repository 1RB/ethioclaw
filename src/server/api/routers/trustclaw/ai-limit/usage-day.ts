import moment from "moment";

/** Usage is counted by days in UTC, the same for everyone. */
export function getUsageDay(): string {
  return moment.utc().format("YYYY-MM-DD");
}

export function getUsageDayStart(): Date {
  return moment.utc().startOf("day").toDate();
}

/** When the next day starts, and with it a new count. */
export function getUsageReset(): Date {
  return moment.utc().add(1, "day").startOf("day").toDate();
}
