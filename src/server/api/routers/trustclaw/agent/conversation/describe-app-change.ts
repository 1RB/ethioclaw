import { describeAction } from "../approvals/describe-action";
import { describeApp } from "../approvals/describe-app";
import { splitSlug } from "../approvals/split-slug";

const MAX_SUBJECT_CHARS = 80;

const PAST: Record<string, string> = {
  add: "added",
  archive: "archived",
  book: "booked",
  cancel: "cancelled",
  create: "created",
  delete: "deleted",
  duplicate: "duplicated",
  forward: "forwarded",
  insert: "added",
  invite: "invited",
  move: "moved",
  patch: "updated",
  post: "posted",
  publish: "published",
  remove: "removed",
  rename: "renamed",
  reply: "replied",
  schedule: "scheduled",
  send: "sent",
  share: "shared",
  trash: "deleted",
  update: "updated",
  upload: "uploaded",
};

/** The page's own words aren't repeated here, since nobody can vouch for them. */
const IN_BROWSER: Record<string, [done: string, base: string]> = {
  browser_open: ["Opened a website", "open the website"],
  browser_click: ["Clicked on a website", "click on the website"],
  browser_click_at: ["Clicked on a website", "click on the website"],
  browser_drag: ["Moved something on a website", "move it on the website"],
  browser_fill: ["Filled in a form", "fill in the form"],
  browser_type: ["Typed on a website", "type on the website"],
  browser_key: ["Used a website", "use the website"],
  browser_upload: ["Uploaded a file to a website", "upload the file"],
};

const RECIPIENT_VERBS = new Set(["send", "reply", "forward", "share"]);
const RECIPIENT_KEYS = [
  "recipient_email",
  "recipient",
  "to",
  "email",
  "channel",
];
const SUBJECT_KEYS = ["summary", "title", "name", "subject"];

export interface AppChange {
  /** "Email sent to sara@example.com" */
  done: string;
  /** "Didn't send email to sara@example.com" */
  failed: string;
  /** "Email to sara@example.com may have been sent. Check Gmail" */
  uncertain: string;
}

function findText(
  args: Record<string, unknown>,
  keys: string[],
): string | undefined {
  const value = keys
    .map((key) => args[key])
    .map((found) => (Array.isArray(found) ? found.join(", ") : found))
    .find((text): text is string => typeof text === "string" && text !== "");
  if (!value) return undefined;
  const chars = Array.from(value);
  return chars.length > MAX_SUBJECT_CHARS
    ? `${chars.slice(0, MAX_SUBJECT_CHARS - 1).join("")}…`
    : value;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** What one call to an app did, didn't do, or may have done, in words. */
export function describeAppChange(
  slug: string,
  args: Record<string, unknown>,
): AppChange {
  const { action, isCode } = splitSlug(slug);
  const app = describeApp([slug]).name;
  if (isCode) {
    return {
      done: "Ran code",
      failed: "The code didn't finish",
      uncertain: "Code may have run",
    };
  }

  const inBrowser = Object.hasOwn(IN_BROWSER, slug) && IN_BROWSER[slug];
  if (inBrowser) {
    const [done, base] = inBrowser;
    return {
      done,
      failed: `Didn't ${base}`,
      uncertain: `${done}, and that may have gone through. Check there`,
    };
  }

  const [first = "", ...rest] = action;
  const verb = Object.hasOwn(PAST, first) ? first : first.replace(/s$/, "");
  const past = Object.hasOwn(PAST, verb) ? PAST[verb] : undefined;
  const object = rest.join(" ");

  const recipient = RECIPIENT_VERBS.has(verb)
    ? findText(args, RECIPIENT_KEYS)
    : undefined;
  const subject = recipient ? undefined : findText(args, SUBJECT_KEYS);
  const detail = recipient ? ` to ${recipient}` : subject ? `: ${subject}` : "";

  if (!past) {
    const text = `${describeAction([slug])} in ${app}${detail}`;
    return {
      done: `Done: ${text}`,
      failed: `Didn't work: ${text}`,
      uncertain: `This may have gone through: ${text}. Check ${app}`,
    };
  }
  // "Email sent" reads well for a short noun, not for a whole phrase.
  const isNoun =
    rest.length > 0 &&
    rest.length <= 2 &&
    !/^(a|an|the|to|as|from|in)$/.test(rest[0] ?? "");
  const phrase = object ? ` ${object}` : "";
  return {
    done: isNoun
      ? `${capitalize(object)} ${past}${detail}`
      : `${capitalize(past)}${phrase}${detail}`,
    failed: `Didn't ${verb}${phrase}${detail}`,
    uncertain: isNoun
      ? `${capitalize(object)}${detail} may have been ${past}. Check ${app}`
      : `This may have been ${past}${detail}. Check ${app}`,
  };
}
