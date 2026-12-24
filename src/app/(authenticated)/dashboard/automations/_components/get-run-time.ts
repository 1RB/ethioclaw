import moment from "moment";

/**
 * When something due at `dueAt` really runs. With one check a day that is the
 * first check from then on, which can be almost a day later.
 */
export function getRunTime(dueAt: Date, dailyCheck: string | null): Date {
  if (!dailyCheck) return dueAt;
  const [hour, minute] = dailyCheck.split(":").map(Number);
  const check = moment
    .utc(dueAt)
    .set({ hour, minute, second: 0, millisecond: 0 });
  if (check.isBefore(dueAt)) check.add(1, "day");
  return check.toDate();
}
