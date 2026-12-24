import moment from "moment";
import { db } from "~/server/clients/db";
import type { RunRecorder } from "../run-recorder";

const POLL_MS = 1_000;
/** Typing holds a run back at most this long after the last message. */
export const COMPOSING_LIMIT_MS = 8_000;
const COMPOSING_POLL_MS = 250;

/**
 * Why a turn ends before the model is done.
 * - "dropped": something new came before it had done or said anything
 * - "unread": something new came later
 * - "replaced": an edit or unsend took the reply out of play
 * - "lost": another run took over the conversation
 * - "limit": the day's limit for models is reached
 */
export type TurnEnding =
  | "stopped"
  | "dropped"
  | "unread"
  | "acknowledged"
  | "time"
  | "limit"
  | "replaced"
  | "lost";

interface TurnControlParams {
  instanceId: string;
  runId: string;
  replyId: string;
  /** When the user last sent something. */
  lastSentAt: Date;
  /** When the turn has to end even in the middle of a step. */
  cutOffAt: Date;
  recorder: RunRecorder;
}

interface TurnState {
  isOwned: boolean;
  isReplyOwned: boolean;
  isStopRequested: boolean;
  hasUnread: boolean;
  isComposing: boolean;
}

/**
 * Watches the database for what should end a turn early, since the request that
 * asks for it can land on any process.
 */
export class TurnControl {
  ending: TurnEnding | null = null;
  private readonly controller = new AbortController();
  private timer: ReturnType<typeof setInterval> | undefined;
  private isPolling = false;

  constructor(private readonly params: TurnControlParams) {}

  get signal(): AbortSignal {
    return this.controller.signal;
  }

  start() {
    this.timer = setInterval(() => void this.poll(), POLL_MS);
    this.timer.unref();
  }

  stop() {
    clearInterval(this.timer);
  }

  /** The first reason counts. */
  end(ending: TurnEnding) {
    this.ending ??= ending;
  }

  abort(ending: TurnEnding) {
    this.end(ending);
    this.params.recorder.end();
    this.controller.abort();
  }

  /**
   * Whether a change must not start now. While the user is typing, it waits for
   * them first. Asked right before every change, so a run that lost its reply or
   * was stopped since the last poll doesn't act either.
   */
  readonly shouldSkip = async (): Promise<boolean> => {
    const limit = moment(this.params.lastSentAt).add(COMPOSING_LIMIT_MS, "ms");
    for (;;) {
      if (this.signal.aborted) return true;
      const state = await this.read();
      if (!state.isOwned || !state.isReplyOwned) return true;
      if (state.isStopRequested || state.hasUnread) return true;
      if (!state.isComposing || moment().isSameOrAfter(limit)) return false;
      await new Promise((resolve) => setTimeout(resolve, COMPOSING_POLL_MS));
    }
  };

  /** Asked between two steps: whether a newer message should be read first. */
  async hasUnread(): Promise<boolean> {
    return (await this.read()).hasUnread;
  }

  private async read(): Promise<TurnState> {
    const { instanceId, runId, replyId } = this.params;
    const [instance, reply, unread] = await Promise.all([
      db.composioClawInstance.findUnique({
        where: { id: instanceId },
        select: {
          activeRunId: true,
          stopRequestedReplyId: true,
          composingUntil: true,
        },
      }),
      db.message.findUnique({
        where: { id: replyId },
        select: { runId: true },
      }),
      // Notes wait for their turn. Only what the user writes interrupts.
      db.message.findFirst({
        where: {
          instanceId,
          role: "user",
          messageType: "regular",
          needsReply: true,
          deletedAt: null,
        },
        select: { id: true },
      }),
    ]);
    return {
      isOwned: instance?.activeRunId === runId,
      isReplyOwned: reply?.runId === runId,
      isStopRequested: instance?.stopRequestedReplyId === replyId,
      hasUnread: unread !== null,
      isComposing: moment(instance?.composingUntil ?? 0).isAfter(),
    };
  }

  private async poll() {
    if (this.ending) return;
    if (moment().isSameOrAfter(this.params.cutOffAt)) {
      this.abort("time");
      return;
    }
    if (this.isPolling) return;
    this.isPolling = true;
    try {
      const state = await this.read();
      if (!state.isOwned) this.abort("lost");
      else if (!state.isReplyOwned) this.abort("replaced");
      else if (state.isStopRequested) this.abort("stopped");
      else if (state.hasUnread) this.makeRoom();
    } catch (error) {
      console.error("[agent] watching the run failed:", error);
    } finally {
      this.isPolling = false;
    }
  }

  private makeRoom() {
    const { recorder } = this.params;
    if (!recorder.hasStarted) this.abort("dropped");
    else if (recorder.isRunningCalls && !recorder.isRunningChanges) {
      // Nothing is lost by leaving a read, which can take a minute. Its step has
      // said all it will, so waiting for the end of a bubble would be no use.
      this.abort("unread");
    } else if (recorder.isWriting) {
      recorder.endAtBubble(() => this.abort("unread"));
    } else if (!recorder.isRunningChanges) this.abort("unread");
    // A change that is running finishes. `hasUnread` ends the turn after its step.
  }
}
