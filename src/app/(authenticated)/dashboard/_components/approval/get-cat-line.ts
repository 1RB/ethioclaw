import { describeAction } from "~/server/api/routers/trustclaw/agent/approvals/describe-action";
import type { CardStep } from "./card-step";

/** By the first word of what a call does, as `describeAction` puts it. */
const ASKED: Record<string, string> = {
  Send: "Send",
  Reply: "Send",
  Forward: "Forward",
  Create: "Create",
  Add: "Add",
  Update: "Change",
  Edit: "Change",
  Delete: "Delete",
  Remove: "Remove",
  Archive: "Archive",
  Invite: "Invite",
  Post: "Post",
  Share: "Share",
  Run: "Run",
};
/** One call can take these from many things at once. */
const HITS_MANY = new Set(["Delete", "Remove", "Archive"]);

interface AskedFor {
  slugs: string[];
  callCount: number;
  /** The arguments, or the batch with all of them. */
  input: Record<string, unknown>;
}

const hasList = (value: unknown): boolean =>
  typeof value === "object" &&
  value !== null &&
  ((Array.isArray(value) && value.length > 1) ||
    Object.values(value).some(hasList));

/** The question in as few words as it takes. The card says the rest. */
export function getQuestion({ slugs, callCount, input }: AskedFor): string {
  const actions = [...new Set(slugs.map((slug) => describeAction([slug])))];
  const verbs = [
    ...new Set(actions.map((action) => ASKED[action.split(" ")[0] ?? ""])),
  ];
  const [verb] = verbs;
  const isMany = callCount > 1;

  if (verbs.length > 1) return callCount === 2 ? "Do both?" : "Do all of it?";
  if (!verb) return isMany ? "Are these OK?" : "Is this OK?";
  const isBooking =
    (verb === "Create" || verb === "Add") &&
    actions.every((action) => /\bevent\b/i.test(action));
  if (isBooking) return isMany ? "Book them?" : "Book it?";
  return isMany || (HITS_MANY.has(verb) && hasList(input))
    ? `${verb} these?`
    : `${verb} this?`;
}

/** What the cat says while the card is at `step`. */
export function getCatLine(
  step: CardStep,
  asked: AskedFor,
  isEdited: boolean,
): string {
  switch (step) {
    case "waiting":
      return isEdited ? `Better. ${getQuestion(asked)}` : getQuestion(asked);
    case "editing":
      return "Fix it. I'll wait.";
    case "sending":
      return "On it.";
    case "skipping":
      return "Leaving it.";
  }
}
