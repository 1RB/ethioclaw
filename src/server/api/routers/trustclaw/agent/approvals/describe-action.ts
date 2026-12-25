import { splitSlug } from "./split-slug";

/** Slugs that start with "sends" or "creates" describe rather than instruct. */
const THIRD_PERSON = /^(send|create|add|update|delete|remove|invite|get|list|fetch|find|search|share|schedule|archive|post)s$/;

function describeOne(slug: string): string {
  const { action, isCode } = splitSlug(slug);
  if (isCode) return "run code";
  const [verb = "", ...rest] = action;
  return [verb.replace(THIRD_PERSON, "$1"), ...rest].join(" ").trim();
}

/** What a call does, as an instruction: "Send email", "Run code". */
export function describeAction(slugs: string[]): string {
  const isUnreadable = slugs.some((slug) => /MULTI_EXECUTE_TOOL$/i.test(slug));
  const actions = [...new Set(slugs.map(describeOne))].filter(Boolean);
  if (isUnreadable || actions.length === 0) return "Use an app";

  const text =
    actions.length > 2 ? `${slugs.length} actions` : actions.join(" and ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
