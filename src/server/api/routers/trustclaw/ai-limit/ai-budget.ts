import { env } from "~/env";
import { addUsage } from "./add-usage";
import { AiLimitError } from "./ai-limit-error";
import type { AiUsageRow } from "./ai-usage.schema";
import { getReachedLimit, type AiLimit } from "./get-limits";
import { readUsage } from "./read-usage";
import { getUsageDay } from "./usage-day";

/** So that a run can go over the limit by a few calls only, however many it asks for. */
const MAX_CALLS_AT_ONCE = 4;

/**
 * What one user may still spend on models today. Every write returns the newest
 * counts, so the only query of a model call is the one that records it.
 */
export class AiBudget {
  private usage: (AiUsageRow & { day: string }) | null = null;
  /** What couldn't be saved. The next write takes it along. */
  private unsavedMicros = 0;
  private readonly saving = new Set<Promise<void>>();
  /** Without a key there is nobody to ask. The worker asks through the app. */
  private isPaused = env.IS_WORKER !== "true" && !env.ANTHROPIC_API_KEY;
  private runningCalls = 0;
  /** Calls that wait for another one to end. */
  private readonly waiting: (() => void)[] = [];

  constructor(private readonly userId: string) {}

  /** The limit that is reached as far as is known. */
  get reached(): AiLimit | null {
    if (this.isPaused) return "paused";
    // A count from before midnight says nothing about today.
    return this.usage?.day === getUsageDay()
      ? getReachedLimit(this.usage)
      : null;
  }

  /** The provider refuses every call, so this run makes no more of them. */
  pause(): void {
    this.isPaused = true;
  }

  /** Asks the database, since other runs count too. */
  async check(): Promise<AiLimit | null> {
    const day = getUsageDay();
    this.keep(day, await readUsage(this.userId, day));
    return this.reached;
  }

  /** Waits for its turn, and throws if the call may not start. */
  async startCall(signal?: AbortSignal): Promise<void> {
    if (this.runningCalls < MAX_CALLS_AT_ONCE) this.runningCalls++;
    else await new Promise<void>((resolve) => this.waiting.push(resolve));
    try {
      signal?.throwIfAborted();
      const isKnown = this.isPaused || this.usage?.day === getUsageDay();
      const limit = isKnown ? this.reached : await this.check();
      if (limit) throw new AiLimitError();
    } catch (error) {
      this.letNextStart();
      throw error;
    }
  }

  /** Counts a call that was started, and lets the next one see what is left. */
  async endCall(micros: number): Promise<void> {
    await this.add(micros);
    this.letNextStart();
  }

  /** Never throws: the answer is there and shouldn't be lost. */
  add(micros: number): Promise<void> {
    if (micros <= 0) return Promise.resolve();
    const saving = this.save(micros).finally(() => this.saving.delete(saving));
    this.saving.add(saving);
    return saving;
  }

  /** Waits for calls that were cut off to be counted. */
  async settle(): Promise<void> {
    await Promise.all(this.saving);
  }

  private letNextStart(): void {
    const next = this.waiting.shift();
    if (next) next();
    else this.runningCalls--;
  }

  private async save(micros: number): Promise<void> {
    const day = getUsageDay();
    const sum = micros + this.unsavedMicros;
    this.unsavedMicros = 0;
    try {
      this.keep(day, await addUsage(this.userId, day, sum));
    } catch (error) {
      console.error("[ai-limit] counting a model call failed:", error);
      this.unsavedMicros += sum;
      if (this.usage?.day !== day) return;
      this.keep(day, {
        createdAt: this.usage.createdAt,
        userMicros: this.usage.userMicros + sum,
        totalMicros: this.usage.totalMicros + sum,
      });
    }
  }

  /** Answers can come back out of order, and counts only go up. */
  private keep(day: string, next: AiUsageRow): void {
    const last = this.usage?.day === day ? this.usage : null;
    this.usage = {
      day,
      createdAt: next.createdAt,
      userMicros: Math.max(next.userMicros, last?.userMicros ?? 0),
      totalMicros: Math.max(next.totalMicros, last?.totalMicros ?? 0),
    };
  }
}
