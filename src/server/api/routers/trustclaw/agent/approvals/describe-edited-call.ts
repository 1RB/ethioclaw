import { buildTitle } from "./build-title";
import { describeAction } from "./describe-action";
import { describeTarget } from "./describe-target";
import { getCallArguments } from "./get-call-arguments";

function describeOne(slug: string, args: Record<string, unknown>): string {
  const action = describeAction([slug]);
  const target = describeTarget(args);
  const subject = typeof args.subject === "string" ? args.subject.trim() : "";
  if (target && /email/i.test(action)) {
    return `Email ${target}${subject ? `: ${subject}` : ""}`;
  }
  return target ? `${action}: ${target}` : action;
}

/**
 * The title of a request the user changed. The assistant's sentence was about
 * the old version, so this one is made from the real fields.
 */
export function describeEditedCall(
  slugs: string[],
  input: Record<string, unknown>,
): string {
  // A form has no verb and object to read off. The card names its site
  if (slugs.join() === "browser_fill") return "Fill in the form";
  if (slugs.join() === "browser_type") return "Type on the page";
  const calls = getCallArguments(input);
  const titles =
    calls.length === slugs.length
      ? calls.map((args, index) => describeOne(slugs[index] ?? "", args))
      : [describeAction(slugs)];
  return buildTitle(slugs, { thought: titles.join("; ") });
}
