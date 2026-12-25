import moment from "moment-timezone";
import type { AiLimit } from "./get-limits";
import { getUsageReset } from "./usage-day";

/** Accounts have this until their timezone is known. */
const UNSET_TIMEZONE = "UTC";

/** "today at 7:00 PM", "tomorrow at 3:00 AM" or "at midnight", where they are. */
export function describeReset(timezone: string): string {
  const reset = moment.tz(getUsageReset(), timezone);
  const isToday = reset.isSame(moment.tz(timezone), "day");
  const isMidnight = reset.hour() === 0 && reset.minute() === 0;
  const when = isMidnight
    ? "at midnight"
    : `${isToday ? "today" : "tomorrow"} at ${reset.format("h:mm A")}`;
  return timezone === UNSET_TIMEZONE ? `${when} UTC` : when;
}

/** The reply to a message that no model was asked about. */
export function getLimitReply(limit: AiLimit, timezone: string): string {
  if (limit === "paused") {
    return "The assistant is paused right now, so I can't answer this. It isn't anything you did. Your message is kept here. Ask me again later.";
  }
  const when = describeReset(timezone);
  return limit === "user"
    ? `You've reached today's limit, so I can't answer this now. It starts again ${when}. Your message is kept here. Ask me again then.`
    : `The service is very busy and has reached its limit for today, so I can't answer this now. It isn't anything you did. It starts again ${when}. Your message is kept here. Ask me again then.`;
}

/** The end of a reply that was already being worked on. */
export function getLimitEnding(limit: AiLimit, timezone: string): string {
  if (limit === "paused") {
    return "I'm stopping here because the assistant is paused right now, so this may not be finished. It isn't anything you did. Ask me to go on later.";
  }
  const when = describeReset(timezone);
  return limit === "user"
    ? `I'm stopping here because you've reached today's limit, so this may not be finished. It starts again ${when}. Ask me to go on then.`
    : `I'm stopping here because the service has reached its limit for today, so this may not be finished. It isn't anything you did. It starts again ${when}. Ask me to go on then.`;
}

/** Instead of saving a memory, which needs a model to be found again. */
export function getMemoryRefusal(limit: AiLimit, timezone: string): string {
  if (limit === "paused") {
    return "The assistant is paused right now, so this can't be saved. Try again later.";
  }
  const reason =
    limit === "user"
      ? "You've reached today's limit"
      : "The service has reached its limit for today";
  return `${reason}, so this can't be saved now. It starts again ${describeReset(timezone)}.`;
}

/** Said once a day at most, however many scheduled tasks are due. */
export function getSkippedNote(limit: AiLimit, timezone: string): string {
  if (limit === "paused") {
    return "I skipped a scheduled task because the assistant is paused right now. Your tasks stay on their schedule.";
  }
  const reason =
    limit === "user"
      ? "today's limit is reached"
      : "the service has reached its limit for today";
  return `I skipped a scheduled task because ${reason}. It starts again ${describeReset(timezone)}. Your tasks stay on their schedule.`;
}
