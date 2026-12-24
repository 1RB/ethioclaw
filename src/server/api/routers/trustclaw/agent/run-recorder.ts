import type {
  LanguageModelUsage,
  StepResult,
  StreamTextTransform,
  TextStreamPart,
  ToolSet,
} from "ai";
import { db } from "~/server/clients/db";
import { toPlainRecordSafe, toPrismaJson } from "./context/build-context";
import { HEARTBEAT_MS, type RunStatus } from "./run-status";
import {
  toMessageParts,
  toTextParts,
  toToolPart,
  type RecordedCall,
} from "./to-message-parts";

interface RunRecorderParams {
  messageId: string;
  runId: string;
  maxSteps: number;
  /** Runs once, after the outcome was saved. */
  onSettled?: () => Promise<void>;
}

/**
 * Keeps the reply's row in step with the run: what it did, what it is doing and
 * how it ended. Every write saves all of the current state and waits for the
 * one before it, so a late write can't bring back something older.
 */
export class RunRecorder {
  private status: RunStatus = "running";
  private readonly steps: StepResult<ToolSet>[] = [];
  /** Calls of the current step. A stopped step leaves them here. */
  private readonly calls = new Map<string, RecordedCall>();
  private readonly interrupted = new Map<string, RecordedCall>();
  private text = "";
  private usage: LanguageModelUsage | null = null;

  private queue: Promise<unknown> = Promise.resolve();
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private signal: AbortSignal | undefined;
  private isClosed = false;
  private readonly handleAbort = () => void this.settle("stopped");

  constructor(private readonly params: RunRecorderParams) {}

  begin(signal: AbortSignal | undefined) {
    this.signal = signal;
    this.heartbeat = setInterval(() => void this.save(), HEARTBEAT_MS);
    this.heartbeat.unref();
    // The SDK notices a stop only after its pending read, and says nothing at
    // all when no step had finished. So the signal itself is what counts.
    if (signal?.aborted) this.handleAbort();
    else signal?.addEventListener("abort", this.handleAbort, { once: true });
  }

  /** Follows a streamed run: its unfinished text, and endings `onFinish` misses. */
  observe(): StreamTextTransform<ToolSet> {
    return () => {
      const { readable, writable } = new TransformStream<
        TextStreamPart<ToolSet>,
        TextStreamPart<ToolSet>
      >();
      const reader = readable.getReader();
      let hasFinishedStep = false;

      return {
        writable,
        readable: new ReadableStream<TextStreamPart<ToolSet>>({
          pull: async (controller) => {
            try {
              const { done, value } = await reader.read();
              if (done) {
                if (!hasFinishedStep) await this.interrupt();
                controller.close();
                return;
              }
              if (value.type === "text-delta") this.text += value.text;
              if (value.type === "finish-step") hasFinishedStep = true;
              controller.enqueue(value);
            } catch (error) {
              await this.interrupt();
              // Ending with an error part rather than breaking off tells the
              // browser what happened, and lets visits that follow along end too.
              controller.enqueue({ type: "error", error });
              controller.close();
            }
          },
          cancel: async (reason) => {
            await this.settle("stopped");
            await reader.cancel(reason);
          },
        }),
      };
    };
  }

  /**
   * Records each call before it runs. A call that can't be recorded, because the
   * save failed or a retry took over, doesn't run.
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
          const isRecorded = await this.save();

          if (!isRecorded || abortSignal?.aborted) {
            const error = "Stopped before this ran";
            call.output = { successful: false, error };
            void this.save();
            throw new Error(error);
          }

          try {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- passthrough of the tool's untyped result
            const output = await originalExecute(...args);
            call.output = toPlainRecordSafe(output);
            // A crew member that is stopped reports only its finished calls.
            call.interrupted =
              toolName === "delegate" && abortSignal?.aborted === true;
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            return output;
          } catch (error) {
            // Giving up on a call doesn't undo it at the other end.
            if (abortSignal?.aborted) call.interrupted = true;
            else call.output = { successful: false, error: "The tool failed to run" };
            throw error;
          } finally {
            if (call.interrupted) this.interrupted.set(toolCallId, call);
            void this.save();
          }
        },
      };
    }
    return recorded;
  }

  async finishStep(step: StepResult<ToolSet>) {
    this.steps.push(step);
    for (const { toolCallId } of step.toolCalls) this.calls.delete(toolCallId);
    this.text = "";
    await this.save();
  }

  /** The SDK also calls this for runs that broke off after their first step. */
  async finish(usage: LanguageModelUsage) {
    this.usage = usage;
    this.status = this.isDone()
      ? "complete"
      : this.signal?.aborted
        ? "stopped"
        : "failed";
    await this.close();
  }

  /** Ends the run early: stopped if someone asked for that, otherwise failed. */
  async interrupt() {
    await this.settle(this.signal?.aborted ? "stopped" : "failed");
  }

  private isDone(): boolean {
    const last = this.steps[this.steps.length - 1];
    if (!last || last.finishReason === "error") return false;
    // Tool calls are always followed by another step, up to the limit.
    return (
      last.toolCalls.length === 0 || this.steps.length >= this.params.maxSteps
    );
  }


  private async settle(status: RunStatus) {
    if (this.status !== "running") {
      // The caller's process may end right after this.
      await this.queue;
      return;
    }
    this.status = status;
    await this.close();
  }

  private async close() {
    clearInterval(this.heartbeat);
    this.signal?.removeEventListener("abort", this.handleAbort);
    await this.save();
    if (this.isClosed) return;
    this.isClosed = true;
    await this.params.onSettled?.();
  }

  /** Resolves to whether the row was written. */
  private save(): Promise<boolean> {
    const saved = this.queue.then(() => this.write());
    this.queue = saved;
    return saved;
  }

  private async write(): Promise<boolean> {
    const { messageId, runId } = this.params;
    try {
      const { count } = await db.message.updateMany({
        // After a retry took over, the row has another runId.
        where: { id: messageId, runId },
        data: {
          content: toPrismaJson([
            ...toMessageParts(this.steps, this.interrupted),
            ...[...this.calls.values()].map(toToolPart),
            ...toTextParts(this.text),
          ]),
          runStatus: this.status,
          heartbeatAt: new Date(),
          ...(this.usage && {
            inputTokens: this.usage.inputTokens ?? 0,
            outputTokens: this.usage.outputTokens ?? 0,
            cacheReadTokens:
              this.usage.inputTokenDetails?.cacheReadTokens ?? 0,
            cacheWriteTokens:
              this.usage.inputTokenDetails?.cacheWriteTokens ?? 0,
          }),
        },
      });
      return count > 0;
    } catch (error) {
      console.error("[agent] saving the run failed:", error);
      return false;
    }
  }
}
