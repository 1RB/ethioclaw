import moment from "moment-timezone";
import { z } from "zod";

const time = z.union([
  z.string(),
  z
    .object({ dateTime: z.string().optional(), date: z.string().optional() })
    .transform(({ dateTime, date }) => dateTime ?? date),
]);
const eventTime = z.object({
  start_datetime: time.optional(),
  start_time: time.optional(),
  start: time.optional(),
  end_datetime: time.optional(),
  end_time: time.optional(),
  end: time.optional(),
  event_duration_hour: z.coerce.number().optional(),
  event_duration_minutes: z.coerce.number().optional(),
  timezone: z.string().optional(),
});

const DAY = "ddd, MMM D, YYYY";
const HAS_TIME = /T\d{2}:\d{2}/;
const HAS_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/;

/**
 * "Fri, Mar 6, 2026, 3:00 PM to 4:00 PM (Europe/Berlin)". Times are read as
 * written, never moved to another time zone. Null if any of it isn't clear, so
 * that the raw values are shown instead of a guess.
 */
export function formatWhen(args: Record<string, unknown>): string | null {
  const parsed = eventTime.safeParse(args);
  if (!parsed.success) return null;
  const event = parsed.data;

  const startText = event.start_datetime ?? event.start_time ?? event.start;
  if (!startText) return null;
  const start = moment.parseZone(startText, moment.ISO_8601, true);
  if (!start.isValid()) return null;
  if (!HAS_TIME.test(startText)) return start.format(DAY);

  const endText = event.end_datetime ?? event.end_time ?? event.end;
  const hours = event.event_duration_hour ?? 0;
  const minutes = event.event_duration_minutes ?? 0;
  const end = endText
    ? moment.parseZone(endText, moment.ISO_8601, true)
    : hours || minutes
      ? start.clone().add(hours, "hours").add(minutes, "minutes")
      : null;
  if (end && !end.isValid()) return null;

  const zone =
    event.timezone ??
    (HAS_OFFSET.test(startText) ? `UTC${start.format("Z")}` : null);
  const range = end
    ? `${start.format(`${DAY}, h:mm A`)} to ${end.format(end.isSame(start, "day") ? "h:mm A" : `${DAY}, h:mm A`)}`
    : start.format(`${DAY}, h:mm A`);
  return zone ? `${range} (${zone})` : range;
}
