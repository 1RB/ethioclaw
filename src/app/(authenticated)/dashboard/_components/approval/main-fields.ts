interface MainField {
  label: string;
  /** Argument names as the apps spell them, in the order they are shown. */
  keys: string[];
}

export const MAIN_FIELDS: Record<"email" | "event", MainField[]> = {
  email: [
    {
      label: "To",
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
    { label: "Cc", keys: ["cc", "cc_emails", "cc_recipients"] },
    { label: "Bcc", keys: ["bcc", "bcc_emails", "bcc_recipients"] },
    { label: "Subject", keys: ["subject"] },
    {
      label: "Body",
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
