import { TRPCClientError } from "@trpc/client";
import { z } from "zod";
import type { trpc } from "~/clients/trpc";
import {
  showErrorToast,
  showInfoToast,
  showTrpcErrorToast,
} from "~/components/core/toast-notifications";
import type { ApprovalState } from "~/server/api/routers/assistant/approval-state.schema";
import type { CardState } from "~/server/api/routers/conversation/card-state";
import type { EditOutput } from "~/server/api/routers/conversation/edit.schema";
import { getLiveLabel } from "~/server/api/routers/conversation/get-live-label";
import type { HistoryOutput } from "~/server/api/routers/conversation/history.schema";
import type {
  ReactionEmoji,
  ThreadMessage,
  ThreadPart,
} from "~/server/api/routers/conversation/thread-message";
import type { UnsendOutput } from "~/server/api/routers/conversation/unsend.schema";
import type { WireEvent } from "~/server/api/routers/conversation/wire";
import type { BubbleTarget, LiveRun, OutgoingMessage } from "../contract";
import { applyChunk, type LiveReply } from "./apply-chunk";
import { CardLoads } from "./card-loads";
import { ChatApi, type ChatAnswer } from "./chat-api";
import { conversationStore, EMPTY_CONVERSATION } from "./conversation-store";
import { countWhole } from "./count-whole";
import { getExcerpt } from "./get-excerpt";
import {
  getSavedReaction,
  ItemBuilder,
  toImageParts,
  type Patch,
} from "./item-builder";
import { getLostReason, LOGGED_OUT_KEY, type LostReason } from "./lost-session";
import { mergeRows, removeRows, type Rows } from "./merge-rows";
import { Outbox, type PostResult } from "./outbox";
import type { OutboxEntry } from "./outbox-entry";
import { ReactionOutbox, type PendingReaction } from "./reaction-outbox";
import {
  markFresh,
  noteKnownCards,
  threadSignals,
  whenStill,
} from "./thread-signals";
import { withTimeLimit } from "./with-time-limit";
import { setGoingOn } from "./work-signals";

export type Utils = ReturnType<typeof trpc.useUtils>;

/** With the request itself, changes show within 1.5s, and within 8s at rest. */
const RUNNING_POLL_MS = 1_300;
const IDLE_POLL_MS = 7_300;
/** Streamed text shows at most this often. */
const FLUSH_MS = 50;
const COMPOSING_MS = 2_000;
/** A little after a reaction takes effect on the server. */
const REACTION_POLL_MS = 1_700;
const KICK_PAUSE_MS = 3_000;
const MAX_KICK_PAUSE_MS = 60_000;
const PAGE_FOR_JUMPS = 200;
const FROZEN_MS = 10_000;

const savedToDo = z.object({
  saved: z.literal(true),
  suggestionId: z.string(),
});

interface OpenStream {
  controller: AbortController;
  startedAt: number;
  isIdle: boolean;
  /** The last reply is done. Another only follows if something waits for it. */
  hasSettled: boolean;
}

function getStatus(error: unknown): number | undefined {
  if (!(error instanceof TRPCClientError)) return undefined;
  const data = error.data as { httpStatus?: number } | null | undefined;
  return data?.httpStatus;
}

function isUnreachable(error: unknown): boolean {
  const status = getStatus(error);
  return status === undefined || status >= 500 || status === 429;
}

function countPanelSaves(parts: ThreadPart[] = []): number {
  return parts.filter(
    (part) =>
      part.type === "dynamic-tool" &&
      part.toolName === "panel_save" &&
      part.state === "output-available",
  ).length;
}

/** The to-dos that a reply has saved so far, which can be tapped at once. */
function getSavedToDoIds(parts: ThreadPart[]): string[] {
  return parts.flatMap((part) => {
    if (part.type !== "dynamic-tool" || part.toolName !== "suggest_action") {
      return [];
    }
    const saved = savedToDo.safeParse(part.output);
    return saved.success ? [saved.data.suggestionId] : [];
  });
}

/**
 * The conversation of one assistant in this browser: what the server has, the
 * reply being streamed and what waits to be sent. Lives outside of React, so
 * nothing on screen can interrupt it. Every change ends in `publish`.
 */
export class ConversationEngine {
  private readonly api: ChatApi;
  private readonly outbox: Outbox;
  private readonly reactions: ReactionOutbox;
  private readonly builder = new ItemBuilder();
  private readonly cardLoads = new CardLoads(
    () => this.utils,
    () => this.publish(),
  );

  private rows: Rows = new Map();
  private readonly patches = new Map<string, Patch>();
  private readonly shownParts = new Map<string, ThreadPart[]>();
  private readonly answeredBy = new Map<string, string>();
  private readonly localImages = new Map<string, ThreadPart[]>();
  private cards: Record<string, CardState> = {};
  /** Requests whose answer is on its way. Until it is there, they stay as shown. */
  private readonly decidingIds = new Set<string>();
  /** Decided here. An older answer of the server may still call them open. */
  private readonly decidedIds = new Set<string>();

  private since: string | null = null;
  private olderCursor: string | null = null;
  private historyLoad: Promise<void> | null = null;
  private olderLoad: Promise<void> | null = null;
  private hasOlderFailed = false;

  private stream: OpenStream | null = null;
  private live: LiveReply | null = null;
  private polledRun: LiveRun | null = null;
  private frozen: { replyId: string | null; at: number } | null = null;
  private stopping: { replyId: string | null } | null = null;
  private resumedRunId: string | null = null;

  private pollTimer: ReturnType<typeof setTimeout> | undefined;
  private nextPollDelay: number | undefined;
  private flushTimer: ReturnType<typeof setTimeout> | undefined;
  private polling: Promise<void> | null = null;
  private failedPolls = 0;
  private kickPause = KICK_PAUSE_MS;
  private kickedAt = 0;
  private composedAt = 0;
  private isConnected = false;
  private isDisposed = false;

  constructor(
    readonly instanceId: string,
    private utils: Utils,
    /** Called once, when the server says this isn't the user's any more. */
    private readonly onLost: (reason: LostReason) => void,
  ) {
    this.api = new ChatApi(instanceId);
    const isOnline = () => navigator.onLine;
    this.outbox = new Outbox({
      instanceId,
      isOnline,
      post: (entry) => this.post(entry),
      onChange: () => this.publish(),
    });
    this.reactions = new ReactionOutbox({
      instanceId,
      post: (reaction) => this.postReaction(reaction),
      onChange: () => this.publish(),
    });
    conversationStore.setState({ ...EMPTY_CONVERSATION, instanceId }, true);
  }

  // Lifecycle

  connect(utils: Utils): () => void {
    this.utils = utils;
    this.isConnected = true;
    const wake = () => {
      if (document.visibilityState === "hidden") return;
      this.outbox.retryNow();
      this.reactions.retryNow();
      this.publish();
      void this.poll();
    };
    const handleOffline = () => this.publish();
    const handleStorage = ({ key }: StorageEvent) => {
      if (key === LOGGED_OUT_KEY) this.lose("logged_out");
    };
    const handleUnload = (event: BeforeUnloadEvent) => {
      if (this.outbox.hasUnsavedImages()) event.preventDefault();
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    window.addEventListener("pageshow", wake);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("beforeunload", handleUnload);
    window.addEventListener("storage", handleStorage);

    this.outbox.load();
    this.reactions.load();
    void this.poll();

    return () => {
      this.isConnected = false;
      clearTimeout(this.pollTimer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("online", wake);
      window.removeEventListener("pageshow", wake);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeunload", handleUnload);
      window.removeEventListener("storage", handleStorage);
    };
  }

  /** Ends it for good. Nothing it still hears about reaches the screen. */
  dispose(): void {
    this.isDisposed = true;
    this.isConnected = false;
    clearTimeout(this.pollTimer);
    this.stream?.controller.abort();
    this.outbox.entries = [];
  }

  private lose(reason: LostReason): void {
    if (!this.isDisposed) this.onLost(reason);
  }

  private publish(): void {
    clearTimeout(this.flushTimer);
    this.flushTimer = undefined;
    if (this.isDisposed) return;
    const state = conversationStore.getState();
    const isOnline = navigator.onLine && this.failedPolls < 2;
    const isWaiting = (id: string) =>
      (this.cards[id]?.status ?? "pending") === "pending";
    const messages = this.builder.build({
      rows: this.rows,
      patches: this.patches,
      live: this.live,
      shownParts: this.shownParts,
      answeredBy: this.answeredBy,
      entries: this.outbox.entries,
      localImages: this.localImages,
      isOnline: navigator.onLine,
      countReady: (parts, isRunning) =>
        Math.min(
          this.cardLoads.countReady(parts),
          isRunning ? countWhole(parts, isWaiting) : parts.length,
        ),
      getReactions: (id) => this.reactions.getDelivery(id),
    });
    const stopped = this.stopping?.replyId;
    if (messages.some((m) => m.id === stopped && m.runStatus !== "running")) {
      this.stopping = null;
    }
    // The dots stay until the rest of a reply can be drawn, also if it is over
    const run =
      this.getRun() ?? (this.cardLoads.isWaitedFor() ? state.run : null);
    if (run) setGoingOn(false);
    const isSameRun =
      run?.runId === state.run?.runId &&
      run?.replyId === state.run?.replyId &&
      run?.label === state.run?.label &&
      run?.startedAt === state.run?.startedAt;
    conversationStore.setState({
      messages,
      run: isSameRun ? state.run : run,
      stopping: this.stopping,
      isOnline,
      cards: this.cards,
      hasOlder: this.olderCursor !== null,
      isLoadingOlder: this.olderLoad !== null,
      hasOlderFailed: this.hasOlderFailed,
    });
  }

  private getRun(): LiveRun | null {
    const isStopped =
      this.frozen && Date.now() - this.frozen.at < FROZEN_MS
        ? this.frozen
        : null;
    if (this.stream && !this.stream.isIdle) {
      if (isStopped || (this.stream.hasSettled && !this.hasWaiting())) {
        return null;
      }
      const step = this.live?.parts[this.live.parts.length - 1];
      const isWorking =
        step?.type === "dynamic-tool" && step.state === "input-available";
      return {
        runId: this.polledRun?.runId ?? "",
        replyId: this.live?.id ?? null,
        label: isWorking ? getLiveLabel(step.toolName, step.input) : null,
        startedAt: this.stream.startedAt,
      };
    }
    if (isStopped && isStopped.replyId === this.polledRun?.replyId) return null;
    return this.polledRun;
  }

  /** Whether something the user said has no reply yet. */
  private hasWaiting(): boolean {
    const isOpen = ({ id, waiting }: ThreadMessage) =>
      waiting && !this.answeredBy.has(id);
    return (
      this.outbox.entries.some(
        ({ state }) => state === "accepted" || state === "sending",
      ) || [...this.rows.values()].some(isOpen)
    );
  }

  // Reading

  /** Asks for changes now, and again later for as long as someone is looking. */
  private poll(): Promise<void> {
    this.polling ??= this.load().finally(() => {
      this.polling = null;
      const delay = this.nextPollDelay;
      this.nextPollDelay = undefined;
      this.schedulePoll(delay);
    });
    return this.polling;
  }

  /** For after a change: an answer that was already on its way may not have it. */
  private async pollAfresh(): Promise<void> {
    await this.polling;
    await this.poll();
  }

  private schedulePoll(delay?: number): void {
    if (this.polling) {
      // Its end sets the timer again, and would undo this
      this.nextPollDelay = delay ?? this.nextPollDelay;
      return;
    }
    clearTimeout(this.pollTimer);
    if (!this.isConnected || document.visibilityState === "hidden") return;
    const isElsewhere = this.polledRun !== null && !this.stream;
    this.pollTimer = setTimeout(
      () => void this.poll(),
      delay ?? (isElsewhere ? RUNNING_POLL_MS : IDLE_POLL_MS),
    );
  }

  private async load(): Promise<void> {
    if (this.since === null) return this.loadHistory();
    const { stream } = this;
    try {
      const { since } = this;
      const changes = await withTimeLimit((signal) =>
        this.utils.client.conversation.changes.query({ since }, { signal }),
      );
      if (this.isDisposed) return;
      this.since = changes.since;
      this.failedPolls = 0;
      this.hasOlderFailed = false;
      for (const { id } of changes.messages) {
        if (!this.rows.has(id) && !this.outbox.get(id)) markFresh(id);
      }
      this.take(changes.messages);
      this.rows = removeRows(this.rows, changes.removedIds);
      this.takeCards([...changes.cards, ...changes.pending]);
      // A run that ended while this was on its way isn't running any more, and
      // the dots would come back for a moment
      const run = stream?.isIdle ? null : changes.run;
      this.polledRun = run && {
        ...run,
        startedAt: Math.min(Date.now(), run.startedAt.getTime()),
      };
      conversationStore.setState({
        pending: this.getStillPending(changes.pending),
        openSuggestionIds: changes.openSuggestionIds,
      });
      // The run ended without this browser hearing of it.
      if (!changes.run && !this.live && stream && stream === this.stream) {
        const isOld = Date.now() - stream.startedAt > KICK_PAUSE_MS;
        if (isOld) stream.controller.abort();
      }
      this.publish();
      if (changes.waiting) this.kickSoon();
      else this.kickPause = KICK_PAUSE_MS;
      if (run) void this.resume(run.runId);
    } catch (error) {
      const lost = getLostReason(getStatus(error));
      if (lost) return this.lose(lost);
      if (isUnreachable(error)) this.failedPolls++;
      this.publish();
    }
  }

  private loadHistory(): Promise<void> {
    this.historyLoad ??= this.fetchHistory().finally(() => {
      this.historyLoad = null;
    });
    return this.historyLoad;
  }

  private async fetchHistory(): Promise<void> {
    try {
      const { history } = this.utils.conversation;
      const page = await withTimeLimit((signal) => {
        // Or trying again would wait for the same request
        signal.addEventListener("abort", () => void history.cancel({}));
        return history.fetch({});
      });
      if (this.isDisposed) return;
      this.since = page.since;
      this.failedPolls = 0;
      this.olderCursor = page.nextCursor;
      this.takePage(page);
      conversationStore.setState({
        pending: Object.values(this.cards).filter(
          ({ status }) => status === "pending",
        ),
        openSuggestionIds: page.openSuggestionIds,
        lastReadAt: page.lastReadAt,
        isLoading: false,
        error: null,
      });
      this.publish();
      // What is running, and every request that waits, is only in `changes`.
      this.schedulePoll(0);
    } catch (error) {
      const lost = getLostReason(getStatus(error));
      if (lost) return this.lose(lost);
      if (this.isDisposed) return;
      conversationStore.setState({
        isLoading: false,
        error: error instanceof Error ? error : new Error("Loading failed"),
      });
    }
  }

  retryHistory(): void {
    conversationStore.setState({ isLoading: true, error: null });
    void this.poll();
  }

  private takePage({ messages, cards }: HistoryOutput): void {
    noteKnownCards(cards.map(({ id }) => id));
    this.take(messages);
    this.takeCards(cards);
  }

  /** Every message from the server comes in here. */
  private take(messages: ThreadMessage[]): void {
    const hasNewPanel = messages.some(
      ({ id, parts }) =>
        countPanelSaves(parts) > countPanelSaves(this.rows.get(id)?.parts),
    );
    if (hasNewPanel) this.refreshPanels();
    this.rows = mergeRows(this.rows, messages);
    for (const { id, runStatus } of messages) {
      const row = this.rows.get(id);
      this.reactions.settle(id, (key) => getSavedReaction(row, key));
      if (row?.answeredById) this.answeredBy.delete(id);
      if (runStatus !== "running") {
        this.shownParts.delete(id);
        if (this.live?.id === id) this.live = null;
      }
      const entry = this.outbox.get(id);
      if (entry) this.takeSent(entry);
      else if (row && !row.unsent && this.outbox.isDiscarded(id)) {
        void this.unsend(id).catch(() => undefined);
      }
    }
  }

  /** The cards of panels read them from their own query. */
  private refreshPanels(): void {
    void this.utils.assistant.listPanels.invalidate();
  }

  /** A message of ours is on the server, whether or not we were told so. */
  private takeSent(entry: OutboxEntry): void {
    this.outbox.remove(entry.id);
    if (entry.needsEdit) {
      void this.edit(entry.id, entry.text).catch(showTrpcErrorToast);
    }
  }

  private takeCards(cards: CardState[]): void {
    const changed = cards.filter(
      (card) =>
        !this.decidingIds.has(card.id) &&
        !this.isOutdated(card) &&
        JSON.stringify(card) !== JSON.stringify(this.cards[card.id]),
    );
    if (changed.length === 0) return;
    this.cards = {
      ...this.cards,
      ...Object.fromEntries(changed.map((card) => [card.id, card])),
    };
  }

  /** Nothing goes back to open once it was decided. */
  private isOutdated({ id, status }: CardState): boolean {
    const isOpen = status === "pending" || status === "executing";
    return isOpen && this.decidedIds.has(id);
  }

  private getStillPending(pending: CardState[]): CardState[] {
    const { pending: shown } = conversationStore.getState();
    return [
      ...shown.filter(
        ({ id }) =>
          this.decidingIds.has(id) && !pending.some((card) => card.id === id),
      ),
      ...pending.filter((card) => !this.isOutdated(card)),
    ];
  }

  startDeciding(id: string): void {
    this.decidingIds.add(id);
  }

  /** `status` is what became of the request, or null if it is still open. */
  endDeciding(id: string, status: ApprovalState | null): void {
    this.decidingIds.delete(id);
    if (!status || status === "pending") return;
    if (status !== "executing") this.decidedIds.add(id);
    const card = this.cards[id];
    if (card) this.cards = { ...this.cards, [id]: { ...card, status } };
    conversationStore.setState(({ pending }) => ({
      pending: pending.filter((other) => other.id !== id),
    }));
    this.publish();
  }

  loadOlder(): Promise<void> {
    this.hasOlderFailed = false;
    this.olderLoad ??= this.fetchOlder().finally(() => {
      this.olderLoad = null;
      this.publish();
    });
    this.publish();
    return this.olderLoad;
  }

  private async fetchOlder(untilId?: string): Promise<void> {
    const cursor = this.olderCursor;
    if (!cursor) return;
    try {
      const page = await withTimeLimit((signal) =>
        this.utils.client.conversation.history.query(
          { cursor, ...(untilId && { untilId, limit: PAGE_FOR_JUMPS }) },
          { signal },
        ),
      );
      if (!untilId) await whenStill();
      this.olderCursor = page.nextCursor;
      this.takePage(page);
      this.publish();
    } catch (error) {
      if (untilId) throw error;
      this.hasOlderFailed = true;
    }
  }

  async jumpTo(target: BubbleTarget): Promise<void> {
    try {
      if (this.since === null) await this.loadHistory();
      await this.olderLoad;
      while (!this.rows.has(target.messageId) && this.olderCursor) {
        await this.fetchOlder(target.messageId);
      }
    } catch (error) {
      if (isUnreachable(error)) {
        showTrpcErrorToast(error);
        return;
      }
    }
    if (!this.rows.has(target.messageId)) {
      showInfoToast("That message is gone.");
      return;
    }
    threadSignals.setState({ jump: { target } });
  }

  markRead(messageId: string): void {
    const at = this.rows.get(messageId)?.createdAt;
    const { lastReadAt } = conversationStore.getState();
    if (!at || (lastReadAt && lastReadAt >= at)) return;
    conversationStore.setState({ lastReadAt: at });
    // The next one covers it if this doesn't arrive.
    this.utils.client.conversation.markRead
      .mutate({ messageId })
      .catch(() => undefined);
  }

  // Sending

  send(message: OutgoingMessage): string {
    const { action } = message;
    if (action?.type === "suggestion") {
      const { openSuggestionIds } = conversationStore.getState();
      conversationStore.setState({
        openSuggestionIds: openSuggestionIds.filter((id) => id !== action.id),
      });
    }
    const id = message.id ?? crypto.randomUUID();
    if (this.outbox.get(id) || this.rows.has(id)) return id;
    // One with an id was written before, so it is simply there
    if (!message.id) markFresh(id);
    if (message.images?.length) {
      this.localImages.set(id, toImageParts(message.images));
    }
    this.outbox.add(
      id,
      message,
      message.quote && this.getQuoteExcerpt(message.quote),
    );
    return id;
  }

  private getQuoteExcerpt(quote: NonNullable<OutgoingMessage["quote"]>) {
    if (quote.approvalId) return this.cards[quote.approvalId]?.title;
    const message = this.rows.get(quote.id);
    return message && getExcerpt(message, quote.bubbleKey);
  }

  /** An answer that comes after the end starts nothing any more. */
  private async hear(request: Promise<ChatAnswer>): Promise<ChatAnswer> {
    const answer = await request;
    if (answer.type === "lost") this.lose(answer.reason);
    if (!this.isDisposed || answer.type !== "stream") return answer;
    answer.controller.abort();
    return { type: "queued", message: null };
  }

  private async post(entry: OutboxEntry): Promise<PostResult> {
    const answer = await this.hear(this.api.send(entry));
    if (answer.type === "stream") {
      this.follow(answer);
      return "accepted";
    }
    if (answer.type === "queued") {
      if (answer.message) this.take([answer.message]);
      this.schedulePoll(0);
      return "accepted";
    }
    if (answer.type === "already_started") {
      showInfoToast("That one is already under way.");
      return "dropped";
    }
    if (answer.type === "refused") {
      if (answer.reason) showErrorToast(answer.reason);
      return "refused";
    }
    // Lost isn't refused: it stays unsent for whoever wrote it.
    return "unreachable";
  }

  resend(id: string): void {
    this.outbox.resend(id);
  }

  discard(id: string): void {
    this.outbox.discard(id);
  }

  kick({ willGoOn = false } = {}): void {
    this.kickedAt = Date.now();
    if (willGoOn) setGoingOn(true);
    void this.hear(this.api.kick()).then((answer) => {
      if (answer.type === "stream") return this.follow(answer);
      this.schedulePoll(RUNNING_POLL_MS);
      // Someone else carries it, or nothing comes. The next look tells
      if (willGoOn) setTimeout(() => setGoingOn(false), 2 * RUNNING_POLL_MS);
    });
  }

  /** `changes` says so again until it helps, so this slows down. */
  private kickSoon(): void {
    if (this.stream && !this.stream.isIdle) return;
    if (Date.now() - this.kickedAt < this.kickPause) return;
    this.kickPause = Math.min(this.kickPause * 2, MAX_KICK_PAUSE_MS);
    this.kick();
  }

  composing(): void {
    if (Date.now() - this.composedAt < COMPOSING_MS) return;
    const isAnswered =
      this.getRun() === null &&
      this.outbox.entries.length === 0 &&
      !this.hasWaiting();
    if (isAnswered) return;
    this.composedAt = Date.now();
    this.utils.client.conversation.composing.mutate().catch(() => undefined);
  }

  // Following a run

  private async resume(runId: string): Promise<void> {
    if (this.stream || this.resumedRunId === runId) return;
    this.resumedRunId = runId;
    const answer = await this.hear(this.api.resume(runId));
    if (answer.type !== "stream") return;
    if (this.stream) answer.controller.abort();
    else this.follow(answer);
  }

  private follow({
    events,
    controller,
  }: Extract<ChatAnswer, { type: "stream" }>): void {
    const stream: OpenStream = {
      controller,
      startedAt: Date.now(),
      isIdle: false,
      hasSettled: false,
    };
    this.stream = stream;
    this.publish();
    void this.read(stream, events);
  }

  private async read(
    stream: OpenStream,
    events: AsyncIterable<WireEvent>,
  ): Promise<void> {
    try {
      for await (const event of events) this.handle(stream, event);
    } catch {
      // A dropped connection is no failure: the run goes on without us.
    }
    if (this.stream !== stream) return;
    this.stream = null;
    // Cut off. What is left of the run can still be picked up once.
    if (!stream.isIdle && this.live) this.resumedRunId = null;
    if (this.live) {
      this.keepShown(this.live);
      this.live = null;
    }
    this.publish();
    await this.pollAfresh();
  }

  /** Text stays on screen until the server has at least as much of it. */
  private keepShown({ id, parts }: LiveReply): void {
    if (parts.length > 0) this.shownParts.set(id, parts);
  }

  private handle(stream: OpenStream, event: WireEvent): void {
    switch (event.type) {
      case "saved":
        this.take([event.message]);
        break;
      case "turn": {
        const { replyId, createdAt, answers } = event;
        if (this.live) this.keepShown(this.live);
        this.live = { id: replyId, createdAt, parts: [], textAt: {} };
        this.frozen = null;
        stream.startedAt = Date.now();
        stream.hasSettled = false;
        answers.forEach((id) => this.answeredBy.set(id, replyId));
        if (!this.rows.has(replyId)) markFresh(replyId);
        break;
      }
      case "chunk": {
        if (this.live?.id !== event.replyId || this.frozen) return;
        const next = applyChunk(this.live, event.chunk);
        if (next === this.live) return;
        if (countPanelSaves(next.parts) > countPanelSaves(this.live.parts)) {
          this.refreshPanels();
        }
        this.openToDos(this.live.parts, next.parts);
        this.live = next;
        this.flushTimer ??= setTimeout(() => this.publish(), FLUSH_MS);
        return;
      }
      case "dropped":
        if (this.live?.id === event.replyId) this.live = null;
        this.shownParts.delete(event.replyId);
        this.rows = removeRows(this.rows, [event.replyId]);
        for (const [id, replyId] of this.answeredBy) {
          if (replyId === event.replyId) this.answeredBy.delete(id);
        }
        break;
      case "settled":
        if (this.live?.id === event.message.id) this.live = null;
        this.frozen = null;
        stream.hasSettled = true;
        this.take([event.message]);
        this.schedulePoll(0);
        break;
      case "idle":
        stream.isIdle = true;
        this.polledRun = null;
        break;
    }
    this.publish();
  }

  /** Until the next `changes`, only the reply says that a to-do is open. */
  private openToDos(before: ThreadPart[], after: ThreadPart[]): void {
    const known = getSavedToDoIds(before);
    const added = getSavedToDoIds(after).filter((id) => !known.includes(id));
    if (added.length === 0) return;
    conversationStore.setState(({ openSuggestionIds }) => ({
      openSuggestionIds: [...new Set([...openSuggestionIds, ...added])],
    }));
  }

  // Changing what was said

  async stop(): Promise<void> {
    const replyId = this.getRun()?.replyId ?? null;
    const newestId = replyId ? null : this.outbox.entries.at(-1)?.id;
    const stopping = { replyId };
    this.frozen = { replyId, at: Date.now() };
    this.stopping = stopping;
    this.publish();
    const end = () => {
      if (this.stopping !== stopping) return;
      this.stopping = null;
      this.publish();
    };
    try {
      if (newestId) await this.whenSent(newestId);
      await this.utils.client.conversation.stop.mutate({ replyId });
    } catch (error) {
      this.frozen = null;
      end();
      showTrpcErrorToast(error);
      return;
    }
    await this.pollAfresh();
    // The reply can take a moment longer to end. `publish` sees when it did.
    if (replyId) setTimeout(end, FROZEN_MS);
    else end();
  }

  async edit(id: string, text: string): Promise<EditOutput> {
    const unsent = () =>
      conversationStore.getState().messages.find((item) => item.id === id);
    if (this.outbox.edit(id, text)) {
      const message = unsent();
      if (message) return { outcome: "swapped", message };
    }
    const parts =
      this.rows.get(id)?.parts.filter(({ type }) => type !== "text") ?? [];
    this.patch(id, { parts: [...parts, { type: "text", text }] });
    try {
      await this.whenSent(id);
      const result = await this.utils.client.conversation.edit.mutate({
        id,
        text,
      });
      this.take([result.message]);
      this.answeredBy.delete(id);
      if (result.outcome === "rerun" || result.outcome === "correction") {
        this.kick();
      }
      void this.pollAfresh();
      return result;
    } finally {
      this.patch(id, null);
    }
  }

  async unsend(id: string): Promise<UnsendOutput> {
    if (this.outbox.discard(id)) {
      return {
        alreadyDone: [],
        withdrew: 0,
        savedMemory: false,
        inSummary: false,
      };
    }
    const isUntouched = this.rows.get(id)?.waiting ?? true;
    this.patch(
      id,
      isUntouched
        ? "hidden"
        : { parts: [], quote: null, unsent: { alreadyDone: [] } },
    );
    try {
      await this.whenSent(id);
      const result = await this.utils.client.conversation.unsend.mutate({ id });
      await this.pollAfresh();
      return result;
    } finally {
      this.patch(id, null);
    }
  }

  async restore(id: string): Promise<boolean> {
    if (this.outbox.restore(id)) return true;
    const { message } = await this.utils.client.conversation.restore.mutate({
      id,
    });
    if (!message) return false;
    this.answeredBy.delete(id);
    this.take([message]);
    this.publish();
    if (message.waiting) this.kick();
    return true;
  }

  async retry(replyId: string): Promise<void> {
    const isRerun = this.rows.get(replyId)?.retry === "rerun";
    if (isRerun) this.patch(replyId, "hidden");
    try {
      await this.utils.client.conversation.retry.mutate({ replyId });
      this.answeredBy.clear();
      this.kick();
      await this.pollAfresh();
    } catch (error) {
      showTrpcErrorToast(error);
    } finally {
      this.patch(replyId, null);
    }
  }

  async answer(id: string): Promise<void> {
    try {
      const { message } = await this.utils.client.conversation.answer.mutate({
        id,
      });
      this.answeredBy.delete(id);
      this.take([message]);
      this.publish();
      this.kick();
    } catch (error) {
      showTrpcErrorToast(error);
    }
  }

  react(target: BubbleTarget, emoji: ReactionEmoji | null): void {
    this.reactions.react(target, emoji);
  }

  private async postReaction({
    messageId: id,
    bubbleKey,
    emoji,
  }: PendingReaction): Promise<PostResult> {
    try {
      const { startsTurn, showCard } = await withTimeLimit((signal) =>
        this.utils.client.conversation.react.mutate(
          { id, bubbleKey, emoji },
          { signal },
        ),
      );
      if (showCard) {
        showInfoToast(
          "A reaction doesn't approve it. Use the button on the card.",
          { isAtTop: true },
        );
        void this.jumpTo({
          messageId: id,
          bubbleKey: "",
          approvalId: showCard,
        });
      }
      if (startsTurn) this.schedulePoll(REACTION_POLL_MS);
      else void this.pollAfresh();
      return "accepted";
    } catch (error) {
      const lost = getLostReason(getStatus(error));
      if (lost) this.lose(lost);
      return lost || isUnreachable(error) ? "unreachable" : "refused";
    }
  }

  /** Shows a change ahead of the server. Null ends it. */
  private patch(id: string, patch: Patch | null): void {
    if (patch) this.patches.set(id, patch);
    else this.patches.delete(id);
    this.publish();
  }

  /** The server can only change a message that it has. */
  private async whenSent(id: string): Promise<void> {
    while (this.outbox.get(id) && !this.rows.has(id)) {
      const { state } = this.outbox.get(id) ?? {};
      if (state === "failed" || state === "held_back") return;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
}
