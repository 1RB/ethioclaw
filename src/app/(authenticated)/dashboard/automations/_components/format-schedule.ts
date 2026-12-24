import moment from "moment";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const DAY_ALIASES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function joinWords(words: string[]): string {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function parseNumber(value: string, min: number, max: number): number | null {
  if (!/^\d{1,2}$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= min && parsed <= max ? parsed : null;
}

function parseStep(value: string): number | null {
  if (value === "*") return 1;
  const step = /^\*\/(\d{1,2})$/.exec(value)?.[1];
  return step && Number(step) > 0 ? Number(step) : null;
}

function parseWeekday(value: string): number | null {
  const alias = DAY_ALIASES.indexOf(value.toLowerCase());
  return alias >= 0 ? alias : parseNumber(value, 0, 7);
}

function parseWeekdays(field: string): number[] | null {
  const days = new Set<number>();
  for (const part of field.split(",")) {
    const [from = "", to = from, ...rest] = part.split("-");
    const start = parseWeekday(from);
    const end = parseWeekday(to);
    if (start === null || end === null || rest.length > 0 || start > end) {
      return null;
    }
    for (let day = start; day <= end; day++) days.add(day % 7);
  }
  return [...days].sort((a, b) => a - b);
}

function formatDays(
  dayOfMonth: string,
  month: string,
  dayOfWeek: string,
): string | null {
  if (dayOfWeek === "*" && dayOfMonth === "*") {
    return month === "*" ? "Every day" : null;
  }
  if (dayOfWeek === "*") {
    const date = parseNumber(dayOfMonth, 1, 31);
    if (date === null) return null;
    if (month === "*") {
      return `Every month on the ${moment.localeData().ordinal(date)}`;
    }
    const monthNumber = parseNumber(month, 1, 12);
    return monthNumber === null
      ? null
      : `Every year on ${moment.months(monthNumber - 1)} ${date}`;
  }
  if (dayOfMonth !== "*" || month !== "*") return null;

  const days = parseWeekdays(dayOfWeek);
  if (!days) return null;
  const key = days.join(",");
  if (days.length === 7) return "Every day";
  if (key === "1,2,3,4,5") return "Weekdays";
  if (key === "0,6") return "Weekends";
  return `Every ${joinWords(days.map((day) => DAY_NAMES[day] ?? ""))}`;
}

function formatInterval(minute: string, hour: string): string | null {
  const minuteStep = parseStep(minute);
  if (minuteStep !== null && hour === "*") {
    return minuteStep === 1 ? "Every minute" : `Every ${minuteStep} minutes`;
  }

  const hourStep = parseStep(hour);
  const pastHour = parseNumber(minute, 0, 59);
  if (hourStep === null || pastHour === null) return null;
  const every = hourStep === 1 ? "Every hour" : `Every ${hourStep} hours`;
  return pastHour === 0 ? every : `${every} at ${pastHour} minutes past`;
}

function formatTimes(minute: string, hour: string): string | null {
  const parsedMinute = parseNumber(minute, 0, 59);
  if (parsedMinute === null) return null;
  const times: string[] = [];
  for (const part of hour.split(",")) {
    const parsedHour = parseNumber(part, 0, 23);
    if (parsedHour === null) return null;
    // UTC, so a daylight saving gap can't shift the clock time.
    times.push(
      moment
        .utc({ hour: parsedHour, minute: parsedMinute })
        .format("h:mm A"),
    );
  }
  return joinWords(times);
}

/** Turns a cron expression into words, or shows it as is when it's unusual. */
export function formatSchedule(expression: string): string {
  const fields = expression.trim().split(/\s+/);
  const fallback = `Custom schedule (${expression})`;
  if (fields.length !== 5) return fallback;
  const [minute = "", hour = "", dayOfMonth = "", month = "", dayOfWeek = ""] =
    fields.map((field) => (field === "?" ? "*" : field));

  const days = formatDays(dayOfMonth, month, dayOfWeek);
  if (!days) return fallback;

  const interval = formatInterval(minute, hour);
  if (interval) {
    return days === "Every day"
      ? interval
      : `${interval}, ${days.charAt(0).toLowerCase()}${days.slice(1)}`;
  }

  const times = formatTimes(minute, hour);
  return times ? `${days} at ${times}` : fallback;
}
