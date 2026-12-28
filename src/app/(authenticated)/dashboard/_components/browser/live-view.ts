import { createStore } from "zustand/vanilla";
import { INSTANCE_HEADER } from "~/server/api/instance-header";
import {
  liveEvent,
  type LiveEvent,
  type LiveState,
} from "~/server/browser/live/live-event.schema";
import { readLines } from "./read-lines";

export type LiveFrame = Extract<LiveEvent, { type: "frame" }>;
export type LivePointer = Extract<LiveEvent, { type: "pointer" }>;

export interface LiveViewState {
  /**
   * "off" before anyone looked, and once it isn't needed. "lost" while it tries
   * to get back. "closed" when there is no page any more.
   */
  status: "off" | "starting" | "live" | "lost" | "closed";
  state: LiveState | null;
  pointer: LivePointer | null;
  /** Of the page, in its own pixels. Null until there is a picture. */
  size: { width: number; height: number } | null;
  /** What the assistant did there before, the last one at the end. */
  trail: string[];
}

export interface LiveWish {
  instanceId: string;
  session: string | null;
  /** The assistant is at it, so a page will open if there is none. */
  isWorking: boolean;
  /** Someone has it open large, so it goes on for as long as there is a page. */
  isOpened: boolean;
}

/** The server says something at least every 10 seconds. */
const SILENCE_MS = 25_000;
const RETRY_MS = [0, 1_000, 2_000, 4_000, 8_000, 15_000];
const MAX_TRAIL = 4;
/** For the large view to take over from the card, or a scroll to come back. */
const LEAVE_MS = 1_500;
/** For the page to come to rest after the last step. */
const LINGER_MS = 2_500;

const isHeld = (state: LiveState | null) =>
  state !== null && (state.control === "user" || state.asked !== null);

/**
 * One reply's browser as it is right now. It is connected only while someone looks
 * and there is something to see, and its last picture stays.
 */
export class LiveView {
  readonly store = createStore<LiveViewState>(() => ({
    status: "off",
    state: null,
    pointer: null,
    size: null,
    trail: [],
  }));
  frame: LiveFrame | null = null;
  private readonly wishes = new Map<symbol, LiveWish>();
  private readonly painters = new Set<(frame: LiveFrame) => void>();
  private controller: AbortController | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private silence: ReturnType<typeof setTimeout> | undefined;
  private linger: ReturnType<typeof setTimeout> | undefined;
  private leaving: ReturnType<typeof setTimeout> | undefined;
  private attempts = 0;

  /** Keeps it connected for as long as the wish stands. Set it again to change it. */
  want(who: symbol, wish: LiveWish | null): void {
    if (wish) this.wishes.set(who, wish);
    else this.wishes.delete(who);
    clearTimeout(this.leaving);
    if (this.wishes.size === 0) {
      this.leaving = setTimeout(() => this.disconnect(), LEAVE_MS);
      return;
    }
    if (!this.controller && this.timer === undefined) return this.connect();
    this.leaveIfDone();
  }

  /** There may be a page now, after there was none. */
  lookAgain(): void {
    if (this.wishes.size === 0 || this.controller) return;
    this.attempts = 0;
    this.connect();
  }

  onFrame(paint: (frame: LiveFrame) => void): () => void {
    this.painters.add(paint);
    if (this.frame) paint(this.frame);
    return () => this.painters.delete(paint);
  }

  /** For when a picture from the server took its place. */
  forgetFrame(): void {
    if (!this.controller) this.frame = null;
  }

  /** What a change of the user's own answered with, ahead of the stream. */
  setState(state: LiveState): void {
    this.noteState(state);
    this.leaveIfDone();
  }

  setClosed(): void {
    this.disconnect();
    this.store.setState({ status: "closed", state: null });
  }

  /** The name to take it over by, once there is a page. */
  whenOpen(limitMs: number): Promise<string | null> {
    const known = this.store.getState().state?.session;
    if (known) return Promise.resolve(known);
    return new Promise((resolve) => {
      const finish = (session: string | null) => {
        clearTimeout(timer);
        stop();
        resolve(session);
      };
      const timer = setTimeout(() => finish(null), limitMs);
      const stop = this.store.subscribe(({ status, state }) => {
        if (state?.session) finish(state.session);
        else if (status === "closed") finish(null);
      });
    });
  }

  private get wish(): LiveWish | null {
    const all = [...this.wishes.values()];
    const [first] = all;
    if (!first) return null;
    return {
      ...first,
      session: all.find(({ session }) => session)?.session ?? null,
      isWorking: all.some(({ isWorking }) => isWorking),
      isOpened: all.some(({ isOpened }) => isOpened),
    };
  }

  private disconnect(): void {
    clearTimeout(this.timer);
    clearTimeout(this.silence);
    clearTimeout(this.linger);
    this.timer = undefined;
    this.linger = undefined;
    this.attempts = 0;
    this.controller?.abort();
    this.controller = null;
    const { status } = this.store.getState();
    if (status !== "closed") this.store.setState({ status: "off" });
  }

  /** Once the work is over, only what the user has to do there is worth a look. */
  private leaveIfDone(): void {
    const { wish } = this;
    const { state } = this.store.getState();
    const isNeeded =
      !wish || wish.isWorking || wish.isOpened || isHeld(state) || !state;
    if (isNeeded) {
      clearTimeout(this.linger);
      this.linger = undefined;
      return;
    }
    this.linger ??= setTimeout(() => {
      this.linger = undefined;
      this.disconnect();
    }, LINGER_MS);
  }

  private connect(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    const { wish } = this;
    if (!wish) return;
    const controller = new AbortController();
    this.controller = controller;
    void this.follow(wish, controller).then((end) => {
      clearTimeout(this.silence);
      if (this.controller !== controller) return;
      this.controller = null;
      if (end === "closed") {
        this.attempts = 0;
        this.store.setState({ status: "closed", state: null });
        return;
      }
      if (end === "time") this.attempts = 0;
      const wait = RETRY_MS[Math.min(this.attempts, RETRY_MS.length - 1)];
      // The first try again is quick, and most often nobody notices
      if (this.attempts > 0) this.store.setState({ status: "lost" });
      this.attempts++;
      this.timer = setTimeout(() => this.connect(), wait);
    });
  }

  private async follow(
    wish: LiveWish,
    controller: AbortController,
  ): Promise<"time" | "closed" | "lost"> {
    const { signal } = controller;
    const listen = () => {
      clearTimeout(this.silence);
      this.silence = setTimeout(() => controller.abort(), SILENCE_MS);
    };
    const query = new URLSearchParams({
      ...(wish.session && { session: wish.session }),
      ...(wish.isWorking && { wait: "1" }),
    });
    try {
      listen();
      const response = await fetch(`/api/browser/live?${query.toString()}`, {
        headers: { [INSTANCE_HEADER]: wish.instanceId },
        signal,
      });
      // No browser, or no longer theirs. Asking again changes nothing.
      if (response.status < 500 && !response.ok) return "closed";
      if (!response.ok || !response.body) return "lost";
      for await (const line of readLines(response.body)) {
        if (signal.aborted) return "lost";
        listen();
        const event = liveEvent.safeParse(JSON.parse(line)).data;
        if (event?.type === "end") return event.reason;
        if (event) this.take(event);
      }
      return "lost";
    } catch {
      return "lost";
    }
  }

  private noteState(state: LiveState): void {
    const { state: before, trail } = this.store.getState();
    const past = before?.doing;
    const isNew = past && past !== state.doing && past !== trail.at(-1);
    this.store.setState({
      state,
      ...(isNew && { trail: [...trail, past].slice(-MAX_TRAIL) }),
    });
  }

  private take(event: Exclude<LiveEvent, { type: "end" }>): void {
    switch (event.type) {
      case "state":
        this.attempts = 0;
        this.store.setState({ status: event.state });
        this.noteState(event);
        return this.leaveIfDone();
      case "frame": {
        this.frame = event;
        const { width, height } = event;
        const { size } = this.store.getState();
        if (size?.width !== width || size.height !== height) {
          this.store.setState({ size: { width, height } });
        }
        this.painters.forEach((paint) => paint(event));
        return;
      }
      case "pointer":
        this.store.setState({ pointer: event });
        return;
      case "ping":
        return;
    }
  }
}
