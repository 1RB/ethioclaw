import type { DescribedFill } from "~/server/browser/browser-call.schema";

/** The best first. A form to sign up also asks for names, which are none. */
const KINDS = [
  /e-?mail/i,
  /user|login|account|\b(member|customer)? ?id\b/i,
  /phone|mobile/i,
];

/** What they sign in with, or an empty text if the form doesn't say. */
export function findUsername({ fields }: DescribedFill): string {
  const known = fields.flatMap(({ field, value, private: asked }) =>
    asked || !value
      ? []
      : // Without the row that it stands in.
        [{ label: /"([^"]*)"/.exec(field)?.[1] ?? "", value }],
  );
  for (const kind of KINDS) {
    const match = known.find(({ label }) => kind.test(label));
    if (match) return match.value;
  }
  return "";
}
