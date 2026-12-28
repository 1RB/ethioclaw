import type { RouterInputs } from "~/clients/trpc";

export type PageStep = RouterInputs["browser"]["act"]["steps"][number];

const MAX_STEPS = 50;
const MAX_CHARS = 5_000;
const MAX_SCROLL = 10_000;

const clamp = (value: number) =>
  Math.max(-MAX_SCROLL, Math.min(MAX_SCROLL, value));

/** What two steps in a row come to as one, or null if they stay apart. */
function join(a: PageStep, b: PageStep): PageStep | null {
  if (a.type === "type" && b.type === "type") {
    const text = a.text + b.text;
    return text.length <= MAX_CHARS ? { type: "type", text } : null;
  }
  if (a.type === "scroll" && b.type === "scroll") {
    return {
      ...b,
      dx: clamp((a.dx ?? 0) + (b.dx ?? 0)),
      dy: clamp((a.dy ?? 0) + (b.dy ?? 0)),
    };
  }
  return null;
}

/**
 * What the user does on the page, in its order. One request goes at a time, and
 * whatever is done meanwhile goes together with the next. Nothing here is kept.
 */
export class StepQueue {
  private waiting: PageStep[] = [];
  private isSending = false;

  constructor(
    private readonly send: (steps: PageStep[]) => Promise<void>,
    private readonly onError: (error: unknown) => void,
  ) {}

  add(...steps: PageStep[]): void {
    for (const step of steps) {
      const last = this.waiting.at(-1);
      const joined = last && join(last, step);
      if (joined) this.waiting[this.waiting.length - 1] = joined;
      else this.waiting.push(step);
    }
    void this.flush();
  }

  /** Resolves once everything was done, so that nothing comes after it. */
  async finish(): Promise<void> {
    while (this.isSending || this.waiting.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }

  private async flush(): Promise<void> {
    if (this.isSending) return;
    this.isSending = true;
    while (this.waiting.length > 0) {
      const steps = this.waiting.splice(0, MAX_STEPS);
      try {
        await this.send(steps);
      } catch (error) {
        // What was meant for a page that didn't follow would land elsewhere.
        this.waiting = [];
        this.onError(error);
      }
    }
    this.isSending = false;
  }
}
