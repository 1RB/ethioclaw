import { env } from "~/env";
import { addUsage, type CallCosts } from "./add-usage";
import { AiLimitError } from "./ai-limit-error";
import type { AiUsageRow, OwnKeyProblem, OwnKeyState } from "./ai-usage.schema";
import { getFullLimit, hasRoomForExtras, type AiLimit } from "./get-limits";
import type { KeyProblem } from "./is-service-paused";
import { readUsage } from "./read-usage";
import { getUsageDay } from "./usage-day";

/** So that a run can go over the limit by a few calls only, however many it asks for. */
const MAX_CALLS_AT_ONCE = 4;

/** Whose key a call goes to: the app's, or the one that the user brought. */
export type Payer = "app" | "own";

/**
 * What one user may still spend on models today. Every write returns the newest
 * counts, so the only query of a model call is the one that records it. Once a limit is
 * reached, their own key takes over if they have one.
 */
export class AiBudget {
  private usage: (AiUsageRow & { day: string }) | null = null;
  /** What couldn't be saved. The next write takes it along. */
  private unsaved: CallCosts = { app: 0, own: 0 };
  private readonly saving = new Set<Promise<void>>();
  /** Without a key there is nobody to ask. The worker asks through the app. */
  private isPaused = env.IS_WORKER !== "true" && !env.ANTHROPIC_API_KEY;
  /** As last read, which also holds after midnight. */
  private storedKey: OwnKeyState | null = null;
  /** What this run found out about their key. */
  private keyProblem: OwnKeyProblem | null = null;
  private runningCalls = 0;
  /** Calls that wait for another one to end. */
  private readonly waiting: (() => void)[] = [];

  constructor(readonly userId: string) {}

  /** How their own key stands. Null if they have none. */
  get ownKey(): OwnKeyState | null {
    return this.keyProblem ?? this.storedKey;
  }

  /** The limit that ends the run, as far as is known. Not one that their key covers. */
  get reached(): AiLimit | null {
    return this.payer === null ? this.appLimit : null;
  }

  /** Ask before something that isn't a model call and costs more than next to nothing. */
  get hasRoomForExtras(): boolean {
    return this.usage?.day !== getUsageDay() || hasRoomForExtras(this.usage);
  }

  private get appLimit(): AiLimit | null {
    if (this.isPaused) return "paused";
    // A count from before midnight says nothing about today.
    return this.usage?.day === getUsageDay() ? getFullLimit(this.usage) : null;
  }

  private get payer(): Payer | null {
    if (this.appLimit === null) return "app";
    return this.ownKey === "works" ? "own" : null;
  }

  /**
   * The provider refuses every call with this key, so this run makes no more of them.
   * Returns whether the other key can take over.
   */
  noteRefusal(payer: Payer, problem: KeyProblem): boolean {
    if (payer === "app") this.isPaused = true;
    else if (problem === "removed") this.storedKey = null;
    else this.keyProblem = problem;
    return this.payer !== null;
  }

  /** Asks the database, since other runs count too. */
  async check(): Promise<AiLimit | null> {
    const day = getUsageDay();
    this.keep(day, await readUsage(this.userId, day));
    return this.reached;
  }

  /** Waits for its turn, and throws if the call may not start. Returns who pays it. */
  async startCall(signal?: AbortSignal): Promise<Payer> {
    if (this.runningCalls < MAX_CALLS_AT_ONCE) this.runningCalls++;
    else await new Promise<void>((resolve) => this.waiting.push(resolve));
    try {
      signal?.throwIfAborted();
      if (this.usage?.day !== getUsageDay()) await this.check();
      const { payer } = this;
      if (!payer) throw new AiLimitError();
      return payer;
    } catch (error) {
      this.letNextStart();
      throw error;
    }
  }

  /** Counts a call that was started, and lets the next one see what is left. */
  async endCall(micros: number, payer: Payer): Promise<void> {
    await this.add(micros, payer);
    this.letNextStart();
  }

  /** Never throws: the answer is there and shouldn't be lost. */
  add(micros: number, payer: Payer = "app"): Promise<void> {
    if (micros <= 0) return Promise.resolve();
    const saving = this.save(micros, payer).finally(() =>
      this.saving.delete(saving),
    );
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

  private async save(micros: number, payer: Payer): Promise<void> {
    const day = getUsageDay();
    const sum = { ...this.unsaved };
    sum[payer] += micros;
    this.unsaved = { app: 0, own: 0 };
    try {
      this.keep(day, await addUsage(this.userId, day, sum));
    } catch (error) {
      console.error("[ai-limit] counting a model call failed:", error);
      this.unsaved.app += sum.app;
      this.unsaved.own += sum.own;
      if (this.usage?.day !== day) return;
      this.keep(day, {
        ...this.usage,
        userMicros: this.usage.userMicros + sum.app,
        totalMicros: this.usage.totalMicros + sum.app,
      });
    }
  }

  /** Answers can come back out of order, and counts only go up. */
  private keep(day: string, next: AiUsageRow): void {
    const last = this.usage?.day === day ? this.usage : null;
    this.storedKey = next.ownKey;
    this.usage = {
      day,
      createdAt: next.createdAt,
      userMicros: Math.max(next.userMicros, last?.userMicros ?? 0),
      totalMicros: Math.max(next.totalMicros, last?.totalMicros ?? 0),
      ownKey: next.ownKey,
      isOwnKeyBusy: next.isOwnKeyBusy,
    };
  }
}
