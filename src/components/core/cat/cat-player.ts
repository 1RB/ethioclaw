import type { CatAct, CatCue } from "./cat-act";
import clips from "./cat-clips.json";
import { loadSheet, type CatSheet } from "./load-sheet";

const FRAME_MS = 1000 / 30;
/** Leaves a loop from anywhere without a jump. */
const FADE_FRAMES = 4;
/** The longest an act goes on after it stopped being so. */
const LEAVE_MS = 350;
/** After this many rounds it holds still. The others go on for as long as they are true. */
const ROUNDS: Partial<Record<CatAct, number>> = {
  asking: 2,
  done: 1,
  problem: 2,
  private: 1,
  asleep: 3,
};

interface Playing {
  act: CatAct;
  sheet: CatSheet;
  startedAt: number;
  /** Set once it goes back to the resting face. */
  leave: { at: number; from: number } | null;
}

/**
 * Plays the acts on a canvas over the resting face. Each one comes from that
 * face and goes back to it, so any act can follow any other.
 */
export class CatPlayer {
  private cue: CatCue = { act: null, afterMs: 0 };
  private playing: Playing | null = null;
  private timer = 0;
  private leaveTimer = 0;
  /** What is on the canvas, since screens refresh more often than there are frames. */
  private painted = "";
  private request = 0;
  private isDisposed = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly size: "small" | "large",
    private readonly isStill: () => boolean,
  ) {}

  /** The latest cue counts, once it has lasted. */
  setCue(cue: CatCue): void {
    if (cue.act) void loadSheet(cue.act, this.size);
    this.clearTimers();
    if (cue.act !== this.cue.act && cue.afterMs > LEAVE_MS) {
      this.leaveTimer = window.setTimeout(
        () => this.follow({ act: null, afterMs: 0 }),
        LEAVE_MS,
      );
    }
    this.timer = window.setTimeout(() => this.follow(cue), cue.afterMs);
  }

  dispose(): void {
    this.isDisposed = true;
    this.clearTimers();
    cancelAnimationFrame(this.request);
  }

  private clearTimers(): void {
    window.clearTimeout(this.timer);
    window.clearTimeout(this.leaveTimer);
  }

  private follow(cue: CatCue): void {
    this.cue = cue;
    this.advance();
  }

  private advance(): void {
    if (this.isDisposed) return;
    if (this.playing) this.schedule();
    else if (this.cue.act) void this.begin(this.cue.act);
  }

  private async begin(act: CatAct): Promise<void> {
    const sheet = await loadSheet(act, this.size);
    // Without its pictures the resting face stays, and the words beside it say the same
    if (!sheet || this.isDisposed || this.playing || this.cue.act !== act) {
      return;
    }
    this.fit();
    this.playing = { act, sheet, startedAt: performance.now(), leave: null };
    this.schedule();
  }

  /** The window may have moved to a sharper screen since. */
  private fit(): void {
    const { canvas } = this;
    const pixels = Math.round(
      canvas.offsetWidth * Math.min(window.devicePixelRatio, 3),
    );
    if (canvas.width === pixels) return;
    canvas.width = pixels;
    canvas.height = pixels;
  }

  private schedule(): void {
    cancelAnimationFrame(this.request);
    this.request = requestAnimationFrame((now) => this.draw(now));
  }

  private draw(now: number): void {
    const { playing } = this;
    if (!playing) return;
    const { act, sheet } = playing;
    const { frames, loop, out } = clips[act];
    const isOver = this.cue.act !== act;

    if (this.isStill()) {
      if (isOver) return this.rest();
      this.paint(sheet, frames[loop] ?? 0);
      return;
    }

    const passed = Math.max(0, Math.floor((now - playing.startedAt) / FRAME_MS));
    const rounds = Math.floor((passed - loop) / (out - loop));
    const isHeld = rounds >= (ROUNDS[act] ?? Infinity);
    const frame =
      passed < loop
        ? passed
        : isHeld
          ? out - 1
          : loop + ((passed - loop) % (out - loop));

    // What came in is seen to its end first
    if (isOver && !playing.leave && passed >= loop) {
      playing.leave = { at: now, from: frame };
    }
    if (playing.leave) {
      const { at, from } = playing.leave;
      const left = Math.max(0, Math.floor((now - at) / FRAME_MS));
      if (out + left >= frames.length - 1) return this.rest();
      if (this.isNew(`${act} out ${left}`)) {
        this.paint(sheet, frames[out + left] ?? 0);
        if (left < FADE_FRAMES) {
          this.paint(sheet, frames[from] ?? 0, 1 - (left + 1) / FADE_FRAMES);
        }
      }
      return this.schedule();
    }

    const picture = frames[frame] ?? 0;
    if (this.isNew(`${act} ${picture}`)) this.paint(sheet, picture);
    if (!isHeld) this.schedule();
  }

  private isNew(picture: string): boolean {
    if (this.painted === picture) return false;
    this.painted = picture;
    return true;
  }

  private rest(): void {
    this.playing = null;
    this.painted = "";
    this.canvas.style.opacity = "0";
    this.advance();
  }

  private paint({ image, tile }: CatSheet, index: number, alpha = 1): void {
    const context = this.canvas.getContext("2d");
    if (!context) return;
    const columns = image.naturalWidth / tile;
    const { width, height } = this.canvas;
    context.globalAlpha = alpha;
    context.imageSmoothingQuality = "high";
    context.drawImage(
      image,
      (index % columns) * tile,
      Math.floor(index / columns) * tile,
      tile,
      tile,
      0,
      0,
      width,
      height,
    );
    this.canvas.style.opacity = "1";
  }
}
