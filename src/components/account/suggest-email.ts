const DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "icloud.com",
  "protonmail.com",
];
/** Real ones that are a single slip away from those above. */
const LOOKALIKES = new Set(["mail.com", "email.com", "ymail.com"]);

/** Whether one letter was added, left out, mistaken or swapped with the next. */
function isOneSlipAway(typed: string, meant: string): boolean {
  let start = 0;
  while (start < typed.length && typed[start] === meant[start]) start++;
  const rest = typed.slice(start);
  const goal = meant.slice(start);
  const swapped = `${rest.charAt(1)}${rest.charAt(0)}${rest.slice(2)}`;
  return (
    rest.slice(1) === goal ||
    rest === goal.slice(1) ||
    rest.slice(1) === goal.slice(1) ||
    swapped === goal
  );
}

/** The address they probably meant, or null if this one looks fine. */
export function suggestEmail(typed: string): string | null {
  const [name, domain, ...more] = typed.trim().toLowerCase().split("@");
  if (!name || !domain || more.length > 0) return null;
  if (DOMAINS.includes(domain) || LOOKALIKES.has(domain)) return null;
  const meant = DOMAINS.find((known) => isOneSlipAway(domain, known));
  return meant ? `${name}@${meant}` : null;
}
