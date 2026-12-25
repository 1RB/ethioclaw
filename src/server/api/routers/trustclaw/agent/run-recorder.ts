import type {
  LanguageModelUsage,
  StepResult,
  StreamTextTransform,
  TextStreamPart,
  ToolSet,
} from "ai";
import { db } from "~/server/clients/db";
import { toPlainRecordSafe, toPrismaJson } from "./context/build-context";
import { withInstanceLock, type Tx } from "./conversation/with-instance-lock";
import { cutAtBubble } from "./cut-at-bubble";
import { isRefusal } from "./is-refusal";
import { markWhilePending } from "./mark-while-pending";
import { HEARTBEAT_MS, type RunStatus } from "./run-status";
import type { StoredPart } from "./stored-content.schema";
import {
  toMessageParts,
  toTextParts,
  toToolPart,
  type RecordedCall,
} from "./to-message-parts";
import type { ToolEffect } from "./tool-effect.schema";

/** Visits that can't follow the stream see text this late at most. */
const TEXT_SAVE_MS = 1_500;
const CLOSE_ATTEMPTS = 3;

/** What the model hears, so that it doesn't simply try again. */
const MAY_HAVE_RUN =
  "The connection broke off, so this may have gone through. Don't do it again before you checked or asked the user.";

/** The provider's safety check ended the answer, often before its first word. */
const DECLINED =
  "I can't help with that one. If I got you wrong, try saying it another way.";

interface RunRecorderParams {
  instanceId: string;
  messageId: string;
  runId: string;
  /** "complete" for a crew member's row, which has no outcome of its own. */
  initialStatus?: RunStatus;
}

export type CloseResult<T> =
  | { isOwned: true; value: T }
  /** Something else took the reply out of play. Nothing was written. */
  | { isOwned: false };

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Keeps the reply's row in step with the run: what it did, what it is doing and
 * how it ended. Every write saves all of the current state and waits for the
 * one before it, so a late write can't bring back something older.
 */
export class RunRecorder {
  readonly steps: StepResult<ToolSet>[] = [];
  private status: RunStatus;
  /** Every call that was about to run, in the order they came. */
  private readonly calls = new Map<string, RecordedCall>();
  private readonly running = new Map<Promise<void>, RecordedCall>();
  private readonly whenRecorded = new Map<string, () => Promise<void>>();
  /** Text of the step that is being written. */
  private text = "";
  private onBubbleEnd: (() => void) | null = null;
  private isCut = false;
  private hasError = false;
  private isEnding = false;
  /** What the app itself says at the end. */
  private notice: StoredPart[] = [];

  private queue: Promise<unknown> = Promise.resolve();
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private textTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly params: RunRecorderParams) {
    this.status = params.initialStatus ?? "running";
  }

  begin() {
    this.heartbeat = setInterval(() => void this.save(), HEARTBEAT_MS);
    this.heartbeat.unref();
  }

  get hasStarted(): boolean {
    return this.steps.length > 0 || this.calls.size > 0 || this.text !== "";
  }

  get isRunningCalls(): boolean {
    return this.running.size > 0;
  }

  /** Whether one of them may change something, as a crew member's calls can. */
  get isRunningChanges(): boolean {
    return this.getRunningChanges().length > 0;
  }

  private getRunningChanges(): Promise<void>[] {
    return [...this.running].flatMap(([running, { toolName, effect }]) =>
      effect === "read" && toolName !== "delegate" ? [] : [running],
    );
  }

  get isWriting(): boolean {
    return this.text.trim() !== "";
  }

  /** Whether the run reached its own end: the last step said something, and didn't fail. */
  hasFinished(maxSteps: number): boolean {
    const last = this.steps.at(-1);
    if (!last || this.hasError || last.finishReason === "error") return false;
    return last.toolCalls.length === 0 || this.steps.length >= maxSteps;
  }

  getParts(): StoredPart[] {
    const finished = new Set(
      this.steps.flatMap((step) => step.toolCalls.map((c) => c.toolCallId)),
    );
    const unfinished = [...this.calls.values()].filter(
      ({ toolCallId }) => !finished.has(toolCallId),
    );
    return [
      ...toMessageParts(this.steps, this.calls),
      ...toTextParts(this.text),
      ...unfinished.map(toToolPart),
    ];
  }

  /** Says what a call does, right before it does it. */
  readonly recordEffect = (toolCallId: string, effect: ToolEffect) => {
    const call = this.calls.get(toolCallId);
    if (!call) return;
    call.effect = effect;
    // So that an edit made during a long read isn't taken for one after a change.
    if (call.output === null) void this.save();
  };

  /** Runs `work` once the output of the call is on the row. */
  onceRecorded(toolCallId: string, work: () => Promise<void>) {
    this.whenRecorded.set(toolCallId, work);
  }

  /** Lets the current bubble finish, then drops what follows and calls `onEnd`. */
  endAtBubble(onEnd: () => void) {
    this.onBubbleEnd ??= onEnd;
  }

  /** Ends the reply with a sentence of the app's own. */
  addLimitNotice(text: string) {
    this.notice = [{ type: "text", text, isLimitNotice: true }];
  }

  /** From now on no call starts and nothing more is written. */
  end() {
    this.isEnding = true;
    this.isCut = true;
  }

  /** Follows the stream: its unfinished text and its errors. */
  observe(): StreamTextTransform<ToolSet> {
    return () => {
      const { readable, writable } = new TransformStream<
        TextStreamPart<ToolSet>,
        TextStreamPart<ToolSet>
      >();
      const reader = readable.getReader();
      return {
        writable,
        readable: new ReadableStream<TextStreamPart<ToolSet>>({
          pull: async (controller) => {
            try {
              const { done, value } = await reader.read();
              if (done) {
                controller.close();
                return;
              }
              controller.enqueue(this.follow(value));
            } catch (error) {
              this.hasError = true;
              controller.enqueue({ type: "error", error });
              controller.close();
            }
          },
          cancel: (reason) => reader.cancel(reason),
        }),
      };
    };
  }

  private follow(part: TextStreamPart<ToolSet>): TextStreamPart<ToolSet> {
    if (part.type === "error") this.hasError = true;
    if (part.type !== "text-delta") return part;
    if (this.isCut) return { ...part, text: "" };

    const kept = this.onBubbleEnd && cutAtBubble(this.text, part.text);
    if (kept !== null) {
      const text = kept.slice(this.text.length);
      this.text = kept;
      this.isCut = true;
      this.onBubbleEnd?.();
      return { ...part, text };
    }
    this.text += part.text;
    this.textTimer ??= setTimeout(() => {
      this.textTimer = undefined;
      void this.save();
    }, TEXT_SAVE_MS);
    return part;
  }

  /**
   * Records each call before it runs. A call that can't be recorded, because the
   * save failed or the reply belongs to nobody or to another run, doesn't run.
   */
  recordTools(tools: ToolSet): ToolSet {
    const recorded: ToolSet = {};
    for (const [toolName, tool] of Object.entries(tools)) {
      const originalExecute = tool.execute;
      if (!originalExecute) {
        recorded[toolName] = tool;
        continue;
      }
      recorded[toolName] = {
        ...tool,
        execute: async (...args: Parameters<typeof originalExecute>) => {
          const { toolCallId, abortSignal } = args[1];
          const call: RecordedCall = {
            toolCallId,
            toolName,
            input: toPlainRecordSafe(args[0]),
            output: null,
          };
          this.calls.set(toolCallId, call);
          let settle: () => void = () => undefined;
          const running = new Promise<void>((resolve) => (settle = resolve));
          this.running.set(running, call);

          try {
            const isRecorded = await this.save();
            if (!isRecorded || this.isEnding || abortSignal?.aborted) {
              const error = "Stopped before this ran";
              call.effect = "skipped";
              call.output = { successful: false, error };
              throw new Error(error);
            }
            try {
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- passthrough of the tool's untyped result
              const output = await originalExecute(...args);
              call.output = toPlainRecordSafe(output);
              // eslint-disable-next-line @typescript-eslint/no-unsafe-return
              return output;
            } catch (error) {
              // Giving up on a call doesn't undo it at the other end, and
              // neither does a connection that breaks off.
              const isLost = call.effect === "change" && !isRefusal(error);
              if (abortSignal?.aborted || isLost) call.interrupted = true;
              else {
                call.output = {
                  successful: false,
                  error: "The tool failed to run",
                };
              }
              if (isLost) throw new Error(MAY_HAVE_RUN);
              throw error;
            }
          } finally {
            this.running.delete(running);
            const isSaved = await this.save();
            const followUp = this.whenRecorded.get(toolCallId);
            this.whenRecorded.delete(toolCallId);
            if (isSaved) await followUp?.();
            settle();
          }
        },
      };
    }
    return recorded;
  }

  async finishStep(step: StepResult<ToolSet>) {
    this.steps.push(step);
    this.text = "";
    // A run can go on after a call that came before the check.
    this.notice =
      step.finishReason === "content-filter"
        ? [{ type: "text", text: DECLINED, isDeclined: true }]
        : [];
    await this.save();
  }

  /** Waits for calls that can't be taken back, but not forever. */
  async settleCalls(limitMs: number): Promise<void> {
    const changes = this.getRunningChanges();
    if (changes.length === 0) return;
    await Promise.race([Promise.all(changes), wait(limitMs)]);
  }

  /** Shows how it ended before the calls that are still running have settled. */
  async mark(status: RunStatus): Promise<void> {
    this.status = status;
    await this.save();
  }

  /**
   * Saves the outcome and does everything that depends on it in one
   * transaction, so a crash can't leave half of it behind.
   */
  async close<T>(
    status: RunStatus,
    followUp: (tx: Tx) => Promise<T>,
  ): Promise<CloseResult<T>> {
    this.end();
    clearInterval(this.heartbeat);
    clearTimeout(this.textTimer);
    this.status = status;
    await this.queue;

    for (let attempt = 1; ; attempt++) {
      try {
        return await withInstanceLock(this.params.instanceId, async (tx) =>
          (await this.write(tx))
            ? { isOwned: true, value: await followUp(tx) }
            : { isOwned: false },
        );
      } catch (error) {
        if (attempt === CLOSE_ATTEMPTS) throw error;
        await wait(attempt * 500);
      }
    }
  }

  /** Resolves to whether the row was written. */
  save(): Promise<boolean> {
    const saved = this.queue.then(async () => {
      try {
        return await this.write(db);
      } catch (error) {
        console.error("[agent] saving the run failed:", error);
        return false;
      }
    });
    this.queue = saved;
    return saved;
  }

  private async write(client: Tx): Promise<boolean> {
    const { instanceId, messageId, runId } = this.params;
    const parts = this.getParts();
    const { count } = await client.message.updateMany({
      // Once the reply was taken out of play, the row has another runId.
      where: { id: messageId, instanceId, runId },
      data: {
        content: toPrismaJson([
          ...(this.status === "running" ? parts : markWhilePending(parts)),
          ...this.notice,
        ]),
        runStatus: this.status,
        heartbeatAt: new Date(),
        ...this.getTokens(),
      },
    });
    return count > 0;
  }

  private getTokens() {
    const sum = (read: (usage: LanguageModelUsage) => number | undefined) =>
      this.steps.reduce((total, { usage }) => total + (read(usage) ?? 0), 0);
    return {
      inputTokens: sum((usage) => usage.inputTokens),
      outputTokens: sum((usage) => usage.outputTokens),
      cacheReadTokens: sum((usage) => usage.inputTokenDetails?.cacheReadTokens),
      cacheWriteTokens: sum(
        (usage) => usage.inputTokenDetails?.cacheWriteTokens,
      ),
    };
  }
}
