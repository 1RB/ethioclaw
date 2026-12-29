import type { FieldLook } from "./field-look";

interface MainField {
  label: string;
  /** Argument names as the apps spell them, in the order they are shown. */
  keys: string[];
  look?: FieldLook;
}

export const MAIN_FIELDS: Record<"email" | "event", MainField[]> = {
  email: [
    {
      label: "To",
      look: "line",
      keys: [
        "recipient_email",
        "to",
        "to_email",
        "to_emails",
        "to_recipients",
        "recipient",
        "recipients",
        "extra_recipients",
      ],
    },
    { label: "Cc", look: "line", keys: ["cc", "cc_emails", "cc_recipients"] },
    {
      label: "Bcc",
      look: "line",
      keys: ["bcc", "bcc_emails", "bcc_recipients"],
    },
    { label: "Subject", look: "line", keys: ["subject"] },
    {
      label: "Message",
      look: "text",
      keys: ["body", "message_body", "html_body", "text", "message", "content"],
    },
  ],
  event: [
    { label: "What", keys: ["summary", "title", "event_title", "name"] },
    {
      label: "When",
      keys: [
        "start_datetime",
        "start_time",
        "start",
        "end_datetime",
        "end_time",
        "end",
        "event_duration_hour",
        "event_duration_minutes",
        "timezone",
      ],
    },
    { label: "Where", keys: ["location"] },
    { label: "Who", keys: ["attendees", "guests"] },
    { label: "Notes", keys: ["description"] },
  ],
};
