import { z } from "zod";
import {
  bubbleKey,
  reactionEmoji,
  type ReactionEmoji,
} from "~/server/api/routers/conversation/thread-message";
import type { BubbleTarget, ReactionDelivery } from "../contract";
import { readLocal, removeLocal, writeLocal } from "./local-storage";
import { MAX_AGE_MS, RETRY_DELAYS_MS, type PostResult } from "./outbox";

const storedReaction = z.object({
  messageId: z.string(),
  bubbleKey,
  emoji: reactionEmoji.nullable(),
  at: z.number(),
});

export interface PendingReaction extends z.infer<typeof storedReaction> {
  /** "saved" stays until the message itself says so. It looks the same. */
  state: "sending" | "saved" | "failed";
}

interface ReactionOutboxOptions {
  instanceId: string;
  post: (reaction: PendingReaction) => Promise<PostResult>;
  onChange: () => void;
}

/**
 * The user's own reactions until the server has them. They leave at once and
 * survive a reload, so locking the phone right after reacting loses nothing.
 */
export class ReactionOutbox {
  private pending = new Map<string, PendingReaction>();
  /** By message, with a stable identity while nothing changes. */
  private byMessage = new Map<string, Record<string, ReactionDelivery>>();

  constructor(private readonly options: ReactionOutboxOptions) {}

  load(): void {
    for (const stored of readLocal(this.prefix, storedReaction)) {
      const key = getKey(stored);
      if (this.pending.has(key)) continue;
      const isTooOld = Date.now() - stored.at > MAX_AGE_MS;
      this.set({ ...stored, state: isTooOld ? "failed" : "sending" });
      if (!isTooOld) void this.deliver(key);
    }
  }

  set(reaction: PendingReaction): void {
    this.pending.set(getKey(reaction), reaction);
    this.refresh(reaction.messageId);
  }

  react({ messageId, bubbleKey }: BubbleTarget, emoji: ReactionEmoji | null) {
    const reaction = { messageId, bubbleKey, emoji, at: Date.now() };
    writeLocal(this.prefix + getKey(reaction), reaction);
    this.set({ ...reaction, state: "sending" });
    void this.deliver(getKey(reaction));
  }

  getDelivery(messageId: string): Record<string, ReactionDelivery> | undefined {
    return this.byMessage.get(messageId);
  }

  /** Lets go of what the message now says itself. */
  settle(
    messageId: string,
    getSaved: (bubbleKey: string) => ReactionEmoji | null,
  ): void {
    if (!this.byMessage.has(messageId)) return;
    for (const [key, reaction] of this.pending) {
      if (
        reaction.messageId === messageId &&
        reaction.state === "saved" &&
        reaction.emoji === getSaved(reaction.bubbleKey)
      ) {
        this.pending.delete(key);
      }
    }
    this.refresh(messageId);
  }

  /** Sends again what a lost connection stopped. */
  retryNow(): void {
    for (const [key, { state, at }] of this.pending) {
      if (state === "failed" && Date.now() - at < MAX_AGE_MS) {
        void this.deliver(key);
      }
    }
  }

  private get prefix(): string {
    return `reaction:${this.options.instanceId}:`;
  }

  private refresh(messageId: string): void {
    const deliveries = [...this.pending.values()]
      .filter((reaction) => reaction.messageId === messageId)
      .map(({ bubbleKey, emoji, state }) => [
        bubbleKey,
        { emoji, state: state === "failed" ? "failed" : "sending" },
      ]) satisfies Array<[string, ReactionDelivery]>;
    if (deliveries.length === 0) this.byMessage.delete(messageId);
    else this.byMessage.set(messageId, Object.fromEntries(deliveries));
    this.options.onChange();
  }

  private async deliver(key: string): Promise<void> {
    const reaction = this.pending.get(key);
    if (!reaction) return;
    // A newer choice for the same bubble takes over.
    const isCurrent = () => this.pending.get(key)?.at === reaction.at;
    if (reaction.state !== "sending")
      this.set({ ...reaction, state: "sending" });

    for (let attempt = 0; isCurrent(); attempt++) {
      const result = await this.options.post(reaction);
      if (!isCurrent()) return;
      if (result === "accepted" || result === "dropped") {
        removeLocal(this.prefix + key);
        return this.set({ ...reaction, state: "saved" });
      }
      const delay = RETRY_DELAYS_MS[attempt];
      if (result === "refused" || delay === undefined) {
        if (result === "refused") removeLocal(this.prefix + key);
        return this.set({ ...reaction, state: "failed" });
      }
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

function getKey({
  messageId,
  bubbleKey,
}: Pick<BubbleTarget, "messageId" | "bubbleKey">): string {
  return `${messageId}:${bubbleKey}`;
}
