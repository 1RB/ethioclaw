import moment from "moment-timezone";
import { getRunTime } from "~/app/(authenticated)/dashboard/automations/_components/get-run-time";

interface DailyCheckParams {
  /** When the task would be due. */
  nextRun: Date;
  /** See `getDailyCheck`. */
  dailyCheck: string;
  timezone: string;
}

/** What the model hears instead of a schedule that this host can't keep. */
export function describeDailyCheck({
  nextRun,
  dailyCheck,
  timezone,
}: DailyCheckParams): string {
  const format = (date: Date) =>
    moment(date).tz(timezone).format("dddd, MMMM D [at] h:mm A");
  const runAt = format(getRunTime(nextRun, dailyCheck));

  return [
    `Nothing was scheduled. This server looks for due tasks once a day, so what is due ${format(nextRun)} would really run around ${runAt}, their time.`,
    `Tell them that you can't remind them at a set time here yet, and when it would really run. Save the task with its time on a checklist with panel_save, and say that it is on their list.`,
    `Call this again with acceptsDailyCheck: true only after they say that ${runAt} is fine.`,
  ].join(" ");
}
