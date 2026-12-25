export type LineId = "yes" | "numbers" | "event" | "rest" | "thanks";

/** What the assistant still has to answer: a line, or a card that was decided. */
export type Cue = LineId | "email_sent" | "email_skipped" | "event_skipped";

export const LINES: Record<LineId, string> = {
  yes: "ok tell her yes",
  numbers: "say i'll bring the numbers",
  event: "move the call too",
  rest: "what else is on today?",
  thanks: "thanks",
};

export const REACTIONS = [
  { emoji: "❤️", name: "Heart" },
  { emoji: "👍", name: "Thumbs up" },
  { emoji: "👎", name: "Thumbs down" },
  { emoji: "😂", name: "Laugh" },
  { emoji: "‼️", name: "Emphasis" },
  { emoji: "❓", name: "Question" },
] as const;

export type Reaction = (typeof REACTIONS)[number]["emoji"];

export type CardStatus =
  | "pending"
  | "working"
  | "done"
  | "skipped"
  | "withdrawn"
  | "replaced";

export type CardKind = "email" | "event";

export const EMAIL_BODY = "Hi Priya, Thursday at 3 works. Talk then. Alex";

export const CARDS = {
  email: {
    app: { name: "Gmail", logo: "/images/logos/gmail.svg" },
    title: "Tell Priya that Thursday at 3 works",
    fields: [{ label: "To", value: "priya@example.com" }],
    body: EMAIL_BODY,
    asks: "Send this?",
    verb: "Send email",
    done: "Sent to priya@example.com",
    alreadyDone: "Sent an email to priya@example.com",
  },
  event: {
    app: {
      name: "Google Calendar",
      logo: "/images/logos/googlecalendar.svg",
    },
    title: "Move the call with Priya to Thursday at 3 pm",
    fields: [
      { label: "Event", value: "Call with Priya" },
      { label: "New time", value: "Thursday, 3:00 to 3:30 PM" },
    ],
    body: "",
    asks: "Change this?",
    verb: "Update event",
    done: "Updated",
    alreadyDone: "Updated an event in Google Calendar",
  },
} as const;

/** The card a line leads to. */
export const LEADS_TO: Partial<Record<LineId, CardKind>> = {
  yes: "email",
  numbers: "email",
  event: "event",
};

const SIGN = " Alex";
const EXTRA = " I'll bring the numbers.";

export function addNumbers(body: string): string {
  return body.endsWith(SIGN)
    ? `${body.slice(0, -SIGN.length)}${EXTRA}${SIGN}`
    : `${body}${EXTRA}`;
}
