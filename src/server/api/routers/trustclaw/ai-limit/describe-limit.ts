import moment from "moment-timezone";
import type { OwnKeyState } from "./ai-usage.schema";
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

/** What they can do about it themselves. */
function describeWayOn(ownKey: OwnKeyState | null): string {
  if (ownKey === "refused") {
    return "Claude didn't accept your own API key, so I couldn't go on with it. You can replace it in Settings, under API key.";
  }
  return ownKey === "no_credit"
    ? "I couldn't go on with your own API key either, because its account has no credit left or reached its spending limit. Once that is sorted out, check the key again in Settings, under API key."
    : "To go on without waiting, you can add your own Claude API key in Settings, under API key.";
}

/** The reply to a message that no model was asked about. */
export function getLimitReply(
  limit: AiLimit,
  timezone: string,
  ownKey: OwnKeyState | null,
): string {
  const wayOn = describeWayOn(ownKey);
  if (limit === "paused") {
    return `The assistant is paused right now, so I can't answer this. It isn't anything you did. Your message is kept here. Ask me again later. ${wayOn}`;
  }
  const when = describeReset(timezone);
  return limit === "user"
    ? `You've reached today's limit, so I can't answer this now. It starts again ${when}. Your message is kept here. Ask me again then. ${wayOn}`
    : `The service is very busy and has reached its limit for today, so I can't answer this now. It isn't anything you did. It starts again ${when}. Your message is kept here. Ask me again then. ${wayOn}`;
}

/** The end of a reply that was already being worked on. */
export function getLimitEnding(
  limit: AiLimit,
  timezone: string,
  ownKey: OwnKeyState | null,
): string {
  const wayOn = describeWayOn(ownKey);
  if (limit === "paused") {
    return `I'm stopping here because the assistant is paused right now, so this may not be finished. It isn't anything you did. Ask me to go on later. ${wayOn}`;
  }
  const when = describeReset(timezone);
  return limit === "user"
    ? `I'm stopping here because you've reached today's limit, so this may not be finished. It starts again ${when}. Ask me to go on then. ${wayOn}`
    : `I'm stopping here because the service has reached its limit for today, so this may not be finished. It isn't anything you did. It starts again ${when}. Ask me to go on then. ${wayOn}`;
}

/** Said once a day at most, however many scheduled tasks are due. */
export function getSkippedNote(
  limit: AiLimit,
  timezone: string,
  ownKey: OwnKeyState | null,
): string {
  const wayOn = describeWayOn(ownKey);
  if (limit === "paused") {
    return `I skipped a scheduled task because the assistant is paused right now. Your tasks stay on their schedule. ${wayOn}`;
  }
  const reason =
    limit === "user"
      ? "today's limit is reached"
      : "the service has reached its limit for today";
  return `I skipped a scheduled task because ${reason}. It starts again ${describeReset(timezone)}. Your tasks stay on their schedule. ${wayOn}`;
}
