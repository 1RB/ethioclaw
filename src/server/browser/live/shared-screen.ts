import type { CDPSession, Page } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { VIEWPORT, type BrowserSession } from "../session-store";

const QUALITY = 55;
/** They are taken one by one, or they would come in bursts. */
const FRAME_MS = 200;
const CHECK_MS = 200;
/** After this long without a frame the page is looked at, whatever came before. */
const QUIET_MS = 700;
/** The same while nothing seems to happen. */
const CALM_MS = 4_000;
/** Taking a picture can send a frame of its own, which is no news. */
const ECHO_MS = 300;
const RESTART_MS = 1_500;
const ANSWER_MS = 5_000;
/** A tab that stays empty, such as after a download, is shown as it is. */
const BLANK_MS = 2_500;

export interface ScreenFrame {
  /** Base64 of a JPEG. */
  image: string;
  /** Of the page in its own pixels, which clicks are counted in. */
  width: number;
  height: number;
}

type OnFrame = (frame: ScreenFrame) => void;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * What the open tab of a session shows, once for everyone who watches it. The
 * browser sends frames by itself, but it can stop doing so when a page takes the
 * place of another. So each document gets a new start, and pictures taken in
 * between tell whether something was missed.
 */
export class SharedScreen {
  private readonly watchers = new Set<OnFrame>();
  private page: Page | null = null;
  /** The document that the frames were started for. */
  private view = "";
  private last: ScreenFrame | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private isChecking = false;
  private devtools: CDPSession | null = null;
  private startedAt = 0;
  private framedAt = 0;
  /** When the last of the frames is taken. */
  private takenAt = 0;
  /** The last picture that was taken, and how the session was then. */
  private taken: { image: string; at: number; activity: string } | null = null;
  private framesSince = 0;
  private blankSince = 0;

  constructor(private readonly session: BrowserSession) {}

  watch(onFrame: OnFrame): () => void {
    this.watchers.add(onFrame);
    if (this.last) onFrame(this.last);
    if (!this.timer) {
      this.timer = setInterval(() => void this.check(), CHECK_MS);
      void this.check();
    }
    return () => {
      this.watchers.delete(onFrame);
      if (this.watchers.size > 0) return;
      clearInterval(this.timer);
      this.timer = undefined;
      if (!this.isChecking) void this.leave();
    };
  }

  private async check(): Promise<void> {
    if (this.isChecking) return;
    this.isChecking = true;
    try {
      const { page, view } = this.session;
      const isNewPage = page !== this.page;
      const isNew = isNewPage || view !== this.view;
      const canRestart = Date.now() - this.startedAt >= RESTART_MS;
      if (page.isClosed() || this.isBlank(page)) return;
      if (isNew && (isNewPage || canRestart)) await this.start(page, view);
      else if (!isNew) await this.look(page);
    } catch {
      // The page went away or hangs. The next check starts over.
      this.page = null;
    } finally {
      this.isChecking = false;
      if (this.watchers.size === 0) void this.leave();
    }
  }

  /** Frames that are started while a tab loads its first page may never come. */
  private isBlank(page: Page): boolean {
    if (page.url() !== "about:blank") {
      this.blankSince = 0;
      return false;
    }
    this.blankSince ||= Date.now();
    return Date.now() - this.blankSince < BLANK_MS;
  }

  private async start(page: Page, view: string): Promise<void> {
    if (page !== this.page) await this.leave();
    // It may still run from before, and only one can.
    await withTimeout(
      page.screencast.stop(),
      ANSWER_MS,
      "The page doesn't answer",
    ).catch(() => undefined);
    this.page = page;
    this.view = view;
    this.taken = null;
    this.framesSince = 0;
    this.startedAt = Date.now();
    this.framedAt = this.startedAt;
    await withTimeout(
      page.screencast.start({
        size: VIEWPORT,
        quality: QUALITY,
        onFrame: ({ data, viewportWidth, viewportHeight }) => {
          if (page !== this.page) return undefined;
          const now = Date.now();
          this.show({
            image: data.toString("base64"),
            width: viewportWidth,
            height: viewportHeight,
          });
          if (now - (this.taken?.at ?? 0) > ECHO_MS) {
            this.framesSince++;
            this.framedAt = now;
          }
          this.takenAt = Math.max(this.takenAt, now) + FRAME_MS;
          return pause(this.takenAt - now);
        },
      }),
      ANSWER_MS,
      "The page doesn't answer",
    );
  }

  /** What a step of the assistant or of the user changes. */
  private getActivity(): string {
    const { doing, pointer, controlUntil, usedAt, page } = this.session;
    return JSON.stringify([doing, pointer, controlUntil, usedAt, page.url()]);
  }

  /** Takes a picture once the page came to rest, and now and then after that. */
  private async look(page: Page): Promise<void> {
    const now = Date.now();
    if (now - this.framedAt < QUIET_MS) return;
    const activity = this.getActivity();
    const { taken } = this;
    const isNews =
      !taken || this.framesSince > 0 || taken.activity !== activity;
    const age = now - (taken?.at ?? 0);
    if (age < (isNews ? QUIET_MS : CALM_MS)) return;

    this.devtools ??= await page.context().newCDPSession(page);
    const { data: image } = await withTimeout(
      this.devtools.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: QUALITY,
      }),
      ANSWER_MS,
      "The page doesn't answer",
    );
    if (page !== this.page || page !== this.session.page) return;
    const missed =
      this.framesSince === 0 && taken !== null && taken.image !== image;
    const cameNone = this.framesSince === 0 && taken === null;
    this.taken = { image, at: Date.now(), activity };
    this.framesSince = 0;
    if (taken?.image !== image) {
      this.show({ image, ...(page.viewportSize() ?? VIEWPORT) });
    }
    // The browser stopped sending them, or never began.
    if (missed || cameNone) this.view = "";
  }

  private show(frame: ScreenFrame): void {
    if (frame.image === this.last?.image) return;
    this.last = frame;
    for (const onFrame of this.watchers) onFrame(frame);
  }

  private async leave(): Promise<void> {
    const { page, devtools } = this;
    this.page = null;
    this.last = null;
    this.devtools = null;
    this.taken = null;
    if (devtools) devtools.detach().catch(() => undefined);
    if (page && !page.isClosed()) {
      await page.screencast.stop().catch(() => undefined);
    }
  }
}

export function getScreen(session: BrowserSession): SharedScreen {
  return (session.screen ??= new SharedScreen(session));
}
