import { z } from "zod";

const RECIPIENT_KEYS = [
  "recipient_email", "to", "to_email", "to_emails", "to_recipients",
  "recipient", "recipients", "extra_recipients", "cc", "cc_emails",
  "cc_recipients", "bcc", "bcc_emails", "bcc_recipients",
];
const NAME_KEYS = [
  "summary", "title", "name", "event_title", "channel", "channel_name",
];
const MAX_CHARS = 80;

const names = z.union([
  z.string().transform((value) => [value]),
  z.array(
    z.union([
      z.string(),
      z.object({ email: z.string() }).transform(({ email }) => email),
    ]),
  ),
]);

function readNames(args: Record<string, unknown>, keys: string[]): string[] {
  return keys.flatMap((key) => {
    const parsed = names.safeParse(args[key]);
    return parsed.success
      ? parsed.data.map((name) => name.trim()).filter(Boolean)
      : [];
  });
}

/**
 * Who or what a call goes to, from its real arguments: "sara@example.com" or
 * "a@example.com and 2 others". Null if it doesn't say in a field we know.
 */
export function describeTarget(args: Record<string, unknown>): string | null {
  const [first, ...others] = [
    ...new Set(readNames(args, RECIPIENT_KEYS)),
  ];
  if (first) {
    if (others.length === 0) return first;
    return others.length === 1
      ? `${first} and ${others[0]}`
      : `${first} and ${others.length} others`;
  }
  return readNames(args, NAME_KEYS)[0]?.slice(0, MAX_CHARS) ?? null;
}
