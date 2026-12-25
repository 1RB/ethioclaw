import type { OutgoingImage } from "~/server/api/routers/conversation/send-message.schema";
import type {
  ReactionEmoji,
  ThreadMessage,
  ThreadPart,
} from "~/server/api/routers/conversation/thread-message";
import type { Delivery, ReactionDelivery, ThreadItem } from "../contract";
import type { LiveReply } from "./apply-chunk";
import type { Rows } from "./merge-rows";
import type { OutboxEntry } from "./outbox-entry";

/** A change shown before the server confirms it. "hidden" takes the message away. */
export type Patch = Partial<ThreadMessage> | "hidden";

const NO_REACTIONS: Record<string, ReactionDelivery> = {};

export interface ItemSources {
  rows: Rows;
  patches: Map<string, Patch>;
  live: LiveReply | null;
  /** Text that was already on screen before the stream started over. */
  shownParts: Map<string, ThreadPart[]>;
  /** Messages that a reply has started on, which their rows may not say yet. */
  answeredBy: Map<string, string>;
  entries: OutboxEntry[];
  /** Pictures sent from here, so they aren't loaded again under another address. */
  localImages: Map<string, ThreadPart[]>;
  isOnline: boolean;
  /** How many of its parts can be drawn now. The rest isn't shown yet. */
  countReady: (parts: ThreadPart[], isRunning: boolean) => number;
  getReactions: (id: string) => Record<string, ReactionDelivery> | undefined;
}

const BLANK: Omit<
  ThreadMessage,
  "id" | "role" | "parts" | "createdAt" | "updatedAt"
> = {
  source: "web",
  runStatus: "complete",
  turnId: null,
  answeredById: null,
  waiting: false,
  unanswered: false,
  edited: false,
  editable: "never",
  retry: null,
  removal: null,
  unsent: null,
  quote: null,
  reactions: [],
  note: null,
  record: null,
};

function getTextLength(parts: ThreadPart[]): number {
  return parts.reduce(
    (sum, part) => sum + (part.type === "text" ? part.text.length : 0),
    0,
  );
}

/** Text on screen never gets shorter while its reply is still being written. */
function getFurthest(
  parts: ThreadPart[],
  other: ThreadPart[] | undefined,
): ThreadPart[] {
  return other && getTextLength(other) > getTextLength(parts) ? other : parts;
}

function toDelivery(entry: OutboxEntry, isOnline: boolean): Delivery {
  if (entry.state === "accepted") return "sent";
  if (entry.state === "queued" || entry.state === "sending") {
    return isOnline ? "sending" : "offline";
  }
  return entry.state;
}

export function toImageParts(images: OutgoingImage[]): ThreadPart[] {
  return images.map(({ data, width, height }) => ({
    type: "image",
    url: data,
    width,
    height,
  }));
}

/**
 * Puts together what the thread shows. An item keeps its identity until
 * something about it changes, since rows are memoised on it.
 */
export class ItemBuilder {
  private items: ThreadItem[] = [];
  private cache = new Map<string, { from: unknown[]; item: ThreadItem }>();

  build(sources: ItemSources): ThreadItem[] {
    const { rows, patches, live, entries } = sources;
    const messages = [...rows.values()];
    if (live && !rows.has(live.id)) {
      messages.push({
        ...BLANK,
        id: live.id,
        role: "assistant",
        parts: [],
        createdAt: live.createdAt,
        updatedAt: live.createdAt,
        runStatus: "running",
      });
    }
    messages.sort(
      (a, b) =>
        a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1),
    );

    const newest = messages[messages.length - 1]?.createdAt.getTime() ?? 0;
    const cache: typeof this.cache = new Map();
    const items = [
      ...messages
        .filter(({ id }) => patches.get(id) !== "hidden")
        .map((message) => this.toItem(message, sources, cache)),
      ...entries
        .filter(({ id }) => !rows.has(id))
        .map((entry, i) =>
          this.toUnsentItem(entry, newest + i + 1, sources, cache),
        ),
    ];
    this.cache = cache;

    const isSame =
      items.length === this.items.length &&
      items.every((item, i) => item === this.items[i]);
    if (!isSame) this.items = items;
    return this.items;
  }

  private remember(
    id: string,
    from: unknown[],
    cache: typeof this.cache,
    create: () => ThreadItem,
  ): ThreadItem {
    const known = this.cache.get(id);
    const item =
      known?.from.length === from.length &&
      from.every((value, i) => value === known.from[i])
        ? known.item
        : create();
    cache.set(id, { from, item });
    return item;
  }

  private toItem(
    message: ThreadMessage,
    sources: ItemSources,
    cache: typeof this.cache,
  ): ThreadItem {
    const { id } = message;
    const live = sources.live?.id === id ? sources.live : null;
    const row = sources.rows.get(id);
    const patch = sources.patches.get(id);
    const shown = sources.shownParts.get(id);
    const answeredById =
      message.answeredById ?? sources.answeredBy.get(id) ?? null;
    const images = sources.localImages.get(id);
    const reactionDelivery = sources.getReactions(id) ?? NO_REACTIONS;

    const isRunning = message.runStatus === "running";
    const parts = live
      ? getFurthest(live.parts, getFurthest(message.parts, shown))
      : isRunning
        ? getFurthest(message.parts, shown)
        : message.parts;
    const ready = sources.countReady(parts, isRunning || live !== null);
    const isWhole = ready === parts.length;

    return this.remember(
      id,
      [
        row,
        live,
        patch,
        shown,
        answeredById,
        images,
        reactionDelivery,
        isWhole || ready,
      ],
      cache,
      () => {
        const waiting = message.waiting && answeredById === null;
        return {
          ...message,
          parts:
            images && !message.unsent
              ? [...images, ...parts.filter(({ type }) => type !== "image")]
              : parts.slice(0, ready),
          // With something still to come, it isn't over for whoever reads it
          runStatus: isWhole ? message.runStatus : "running",
          answeredById,
          waiting,
          ...(patch !== "hidden" && patch),
          delivery: waiting ? "sent" : null,
          isLive: live !== null,
          reactionDelivery,
        };
      },
    );
  }

  private toUnsentItem(
    entry: OutboxEntry,
    earliest: number,
    { isOnline, rows }: ItemSources,
    cache: typeof this.cache,
  ): ThreadItem {
    const { id, text, quote, excerpt } = entry;
    const delivery = toDelivery(entry, isOnline);
    // Only its place counts. A clock that runs behind must not put it higher up.
    const at = Math.max(entry.typedAt, earliest);

    return this.remember(id, [text, delivery, at], cache, () => ({
      ...BLANK,
      id,
      role: "user",
      parts: [
        ...toImageParts(entry.images),
        ...(text ? [{ type: "text" as const, text }] : []),
      ],
      createdAt: new Date(at),
      updatedAt: new Date(at),
      waiting: true,
      editable: text && !entry.action ? "always" : "never",
      removal: "unsend",
      quote: quote
        ? {
            id: quote.id,
            bubbleKey: quote.bubbleKey,
            approvalId: quote.approvalId ?? null,
            role: rows.get(quote.id)?.role ?? "assistant",
            excerpt: excerpt ?? "",
            deleted: false,
          }
        : null,
      delivery,
      isLive: false,
      reactionDelivery: NO_REACTIONS,
    }));
  }
}

/** The user's reaction to one bubble, as the server has it. */
export function getSavedReaction(
  message: ThreadMessage | undefined,
  bubbleKey: string,
): ReactionEmoji | null {
  for (const reaction of message?.reactions ?? []) {
    if (reaction.actor === "user" && reaction.bubbleKey === bubbleKey) {
      return reaction.emoji;
    }
  }
  return null;
}
