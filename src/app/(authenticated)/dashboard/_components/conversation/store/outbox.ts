import type { OutgoingMessage } from "../contract";
import { readLocal, removeLocal, writeLocal } from "./local-storage";
import { storedEntry, toStored, type OutboxEntry } from "./outbox-entry";

/** After this, a message only goes out when the user taps it. */
export const MAX_AGE_MS = 10 * 60_000;
export const RETRY_DELAYS_MS = [1_000, 3_000];

export type PostResult =
  | "accepted"
  | "refused"
  /** Not now. It goes out once the user taps it. */
  | "held_back"
  | "unreachable"
  | "dropped";

interface OutboxOptions {
  instanceId: string;
  post: (entry: OutboxEntry) => Promise<PostResult>;
  isOnline: () => boolean;
  onChange: () => void;
}

/**
 * The user's messages until the server has them. They go out one after the
 * other, so they arrive in the order they were written, and always under the
 * same id, so trying again never adds one twice.
 */
export class Outbox {
  entries: OutboxEntry[] = [];
  /** Kept for the undo of `discard`. */
  private discarded = new Map<string, OutboxEntry>();
  private isPumping = false;
  private wake: (() => void) | null = null;

  constructor(private readonly options: OutboxOptions) {}

  load(): void {
    const known = new Set(this.entries.map(({ id }) => id));
    const stored = readLocal(this.key(""), storedEntry)
      .filter(({ id }) => !known.has(id))
      .map(
        ({ isFailed, ...entry }): OutboxEntry => ({
          ...entry,
          images: [],
          hasLeft: true,
          needsEdit: false,
          state: isFailed ? "failed" : "queued",
        }),
      );
    this.entries = [...this.entries, ...stored].sort(
      (a, b) => a.typedAt - b.typedAt,
    );
    this.options.onChange();
    void this.pump();
  }

  add(id: string, message: OutgoingMessage, excerpt?: string): void {
    const now = Date.now();
    const newest = this.entries[this.entries.length - 1];
    const entry: OutboxEntry = {
      id,
      text: message.text,
      images: message.images ?? [],
      quote: message.quote,
      excerpt,
      action: message.action,
      typedAt: Math.max(now, (newest?.typedAt ?? 0) + 1),
      confirmedAt: now,
      state: "queued",
      hasLeft: false,
      needsEdit: false,
    };
    this.entries = [...this.entries, entry];
    this.save(entry);
    this.options.onChange();
    void this.pump();
  }

  get(id: string): OutboxEntry | undefined {
    return this.entries.find((entry) => entry.id === id);
  }

  resend(id: string): void {
    const entry = this.get(id);
    if (entry?.state !== "failed" && entry?.state !== "held_back") return;
    this.update(id, { state: "queued", confirmedAt: Date.now() });
    void this.pump();
  }

  /** Changes a message that hasn't left yet. False if it is too late for that. */
  edit(id: string, text: string): boolean {
    const entry = this.get(id);
    if (!entry || entry.state === "sending" || entry.state === "accepted") {
      return false;
    }
    this.update(id, { text, needsEdit: entry.hasLeft });
    this.resend(id);
    return true;
  }

  /** Takes back a message that hasn't left yet. False if it is too late for that. */
  discard(id: string): boolean {
    const entry = this.get(id);
    if (!entry || entry.state === "sending" || entry.state === "accepted") {
      return false;
    }
    this.discarded.set(id, entry);
    this.remove(id);
    return true;
  }

  restore(id: string): boolean {
    const entry = this.discarded.get(id);
    if (!entry) return false;
    this.discarded.delete(id);
    const restored = { ...entry, confirmedAt: Date.now() };
    this.entries = [...this.entries, restored].sort(
      (a, b) => a.typedAt - b.typedAt,
    );
    this.save(restored);
    this.options.onChange();
    void this.pump();
    return true;
  }

  /** The server can have a discarded message after all, if its answer got lost. */
  isDiscarded(id: string): boolean {
    return this.discarded.has(id);
  }

  /** Forgets a message, because the server has it or never will. */
  remove(id: string): void {
    if (!this.get(id)) return;
    this.entries = this.entries.filter((entry) => entry.id !== id);
    removeLocal(this.key(id));
    this.options.onChange();
  }

  /** Tries again at once, for when the connection is back. */
  retryNow(): void {
    this.wake?.();
    void this.pump();
  }

  /** Whether closing the page would lose something. */
  hasUnsavedImages(): boolean {
    return this.entries.some(
      ({ images, state }) => images.length > 0 && state !== "accepted",
    );
  }

  private key(id: string): string {
    return `outbox:${this.options.instanceId}:${id}`;
  }

  private save(entry: OutboxEntry): void {
    if (entry.images.length === 0)
      writeLocal(this.key(entry.id), toStored(entry));
  }

  private update(id: string, change: Partial<OutboxEntry>): void {
    this.entries = this.entries.map((entry) => {
      if (entry.id !== id) return entry;
      const next = { ...entry, ...change };
      if (next.state !== "accepted") this.save(next);
      return next;
    });
    this.options.onChange();
  }

  private async pump(): Promise<void> {
    if (this.isPumping) return;
    this.isPumping = true;
    try {
      let next = this.findNext();
      while (next && this.options.isOnline()) {
        if (Date.now() - next.confirmedAt > MAX_AGE_MS) {
          this.update(next.id, { state: "held_back" });
        } else {
          await this.deliver(next);
        }
        next = this.findNext();
      }
    } finally {
      this.isPumping = false;
    }
  }

  private findNext(): OutboxEntry | undefined {
    return this.entries.find(({ state }) => state === "queued");
  }

  private async deliver(entry: OutboxEntry): Promise<void> {
    const { id } = entry;
    for (let attempt = 0; ; attempt++) {
      this.update(id, { state: "sending", hasLeft: true });
      const result = await this.options.post(entry);
      if (result === "accepted") {
        removeLocal(this.key(id));
        this.update(id, { state: "accepted" });
        return;
      }
      if (result === "dropped") return this.remove(id);
      if (result === "held_back") return this.update(id, { state: result });

      const delay = RETRY_DELAYS_MS[attempt];
      if (result === "refused" || delay === undefined) {
        // Without a connection it isn't the message's fault. It waits.
        const isOffline = result === "unreachable" && !this.options.isOnline();
        return this.update(id, { state: isOffline ? "queued" : "failed" });
      }
      this.update(id, { state: "queued" });
      if (!this.options.isOnline()) return;
      await this.pause(delay);
      const current = this.get(id);
      if (current?.state !== "queued") return;
      entry = current;
    }
  }

  private pause(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        this.wake = null;
        resolve();
      };
      const timer = setTimeout(done, ms);
      this.wake = done;
    });
  }
}
