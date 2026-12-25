import type { CardState } from "~/server/api/routers/conversation/card-state";
import type { ThreadItem } from "../contract";
import { getReplyBlocks, type ReplyBlock } from "../message/get-reply-blocks";
import { getRunNote } from "../message/get-run-note";
import { getWorkSummary } from "../message/get-work-summary";

const GROUP_MS = 3 * 60_000;
const TIME_GAP_MS = 15 * 60_000;

export interface Row {
  message: ThreadItem;
  /** What is left of a reply's blocks here. Empty for the user's messages. */
  blocks: ReplyBlock[];
  /** The first message of its day. */
  startsDay: boolean;
  /** Some time has passed since the one before. */
  hasTime: boolean;
  /** Belongs to the bubble right above or below it. */
  joinsAbove: boolean;
  joinsBelow: boolean;
  source: "Scheduled" | "From Telegram" | null;
}

/** Changes at every midnight of the browser's time zone. */
function getDay(date: Date): number {
  return date.getFullYear() * 400 + date.getMonth() * 32 + date.getDate();
}

/** Which message shows a card or panel that several of them made or changed. */
function findOwners(
  messages: ThreadItem[],
  cards: Record<string, CardState>,
): Map<string, string> {
  const owners = new Map<string, string>();
  const ids = new Set(messages.map(({ id }) => id));
  for (const message of messages) {
    if (message.role === "user") continue;
    for (const block of getReplyBlocks(message)) {
      if (block.type === "card") {
        const recorded = cards[block.approvalId]?.messageId;
        const isElsewhere =
          recorded && recorded !== message.id && ids.has(recorded);
        if (!isElsewhere) owners.set(block.approvalId, message.id + block.key);
      }
      if (block.type === "panel") {
        owners.set(block.panelId, message.id + block.key);
      }
    }
  }
  return owners;
}

function isUndecided(card: CardState | undefined): boolean {
  // One that isn't known yet has only just been made.
  return !card || card.status === "pending" || card.status === "executing";
}

function getShownBlocks(
  message: ThreadItem,
  owners: Map<string, string>,
  cards: Record<string, CardState>,
): ReplyBlock[] {
  return getReplyBlocks(message).flatMap((block): ReplyBlock[] => {
    switch (block.type) {
      case "bubble":
        return !block.whilePending ||
          block.whilePending.some((id) => isUndecided(cards[id]))
          ? [block]
          : [];
      case "card":
        return owners.get(block.approvalId) === message.id + block.key
          ? [block]
          : [];
      case "panel":
        return owners.get(block.panelId) === message.id + block.key
          ? [block]
          : [
              {
                key: block.key,
                type: "receipt",
                text: `Updated ${block.title}`,
                isFailed: false,
              },
            ];
      default:
        return [block];
    }
  });
}

/** Whether a reply has anything to show. One that is only getting ready has not. */
function isShown(message: ThreadItem, blocks: ReplyBlock[]): boolean {
  if (message.role === "user" || blocks.length > 0) return true;
  if (message.runStatus === "running") return false;
  return (
    message.reactions.length > 0 ||
    getRunNote(message, true) !== null ||
    getWorkSummary(message) !== null
  );
}

function getSource({ source, role }: ThreadItem): Row["source"] {
  if (source === "telegram") return "From Telegram";
  return source === "cron" && role === "assistant" ? "Scheduled" : null;
}

function isSameRow(a: Row, b: Row): boolean {
  return (
    a.message === b.message &&
    a.startsDay === b.startsDay &&
    a.hasTime === b.hasTime &&
    a.joinsAbove === b.joinsAbove &&
    a.joinsBelow === b.joinsBelow &&
    a.source === b.source &&
    a.blocks.length === b.blocks.length &&
    a.blocks.every((block, i) => {
      const other = b.blocks[i];
      return (
        block === other ||
        (block.type === "receipt" && block.key === other?.key)
      );
    })
  );
}

/**
 * Turns messages into the rows of the thread. A row that is the same as in
 * `previous` is that very object, so only what changed renders again.
 */
export function buildRows(
  messages: ThreadItem[],
  cards: Record<string, CardState>,
  previous: Map<string, Row>,
): Row[] {
  const owners = findOwners(messages, cards);
  const shown = messages.flatMap((message) => {
    const blocks =
      message.role === "user" ? [] : getShownBlocks(message, owners, cards);
    return isShown(message, blocks) ? [{ message, blocks }] : [];
  });

  const areJoined = (a: number, b: number): boolean => {
    const above = shown[a];
    const below = shown[b];
    if (!above || !below) return false;
    const { message: first } = above;
    const { message: second } = below;
    if (first.role !== second.role || first.unsent || second.unsent)
      return false;
    if (getSource(first) !== getSource(second)) return false;
    const gap = second.createdAt.getTime() - first.createdAt.getTime();
    if (
      gap >= GROUP_MS ||
      getDay(first.createdAt) !== getDay(second.createdAt)
    ) {
      return false;
    }
    if (first.role === "user") return true;
    // Anything but a bubble in between, such as a card, sets them apart.
    return (
      above.blocks[above.blocks.length - 1]?.type === "bubble" &&
      below.blocks[0]?.type === "bubble" &&
      first.runStatus !== "stopped" &&
      first.runStatus !== "failed" &&
      getWorkSummary(first) === null
    );
  };

  return shown.map(({ message, blocks }, i) => {
    const before = shown[i - 1]?.message;
    const startsDay =
      !before || getDay(before.createdAt) !== getDay(message.createdAt);
    const gap = before
      ? message.createdAt.getTime() - before.createdAt.getTime()
      : 0;
    const source = getSource(message);
    const row: Row = {
      message,
      blocks,
      startsDay,
      hasTime: startsDay || gap >= TIME_GAP_MS,
      joinsAbove: areJoined(i - 1, i),
      joinsBelow: areJoined(i, i + 1),
      source:
        source &&
        (startsDay ||
          !before ||
          getSource(before) !== source ||
          before.role !== message.role)
          ? source
          : null,
    };
    const same = previous.get(message.id);
    return same && isSameRow(same, row) ? same : row;
  });
}
