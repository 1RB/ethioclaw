import type { ConversationState, ThreadItem } from "../contract";

export type NextStep =
  /** The suggestions for a first message. */
  | "starters"
  /** Instead of connecting an email account. */
  | "paste_email"
  /** After the first look at their email. */
  | "every_weekday";

const hasCard = ({ parts }: ThreadItem) =>
  parts.some(({ type }) => type === "connect_card");
const isFromThem = ({ role }: ThreadItem) => role === "user";

/** What to offer below the last message, going by what the thread shows. */
export function getNextStep({
  instanceId,
  messages,
  run,
  pending,
  isLoading,
  error,
  hasOlder,
}: ConversationState): NextStep | null {
  if (!instanceId || isLoading || error || run || pending.length > 0) {
    return null;
  }
  if (!hasOlder && !messages.some(isFromThem)) return "starters";

  const last = messages[messages.length - 1];
  if (last?.role !== "assistant" || last.runStatus === "running") return null;
  if (hasCard(last)) return "paste_email";

  const cards = messages.filter(hasCard);
  const [card] = cards;
  const isFirstCatchUp =
    card !== undefined &&
    cards.length === 1 &&
    !hasOlder &&
    last.runStatus === "complete" &&
    !messages.slice(messages.indexOf(card)).some(isFromThem);
  return isFirstCatchUp ? "every_weekday" : null;
}
