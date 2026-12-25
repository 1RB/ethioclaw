import { loadLogo } from "~/components/core/load-logo";
import type { ThreadPart } from "~/server/api/routers/conversation/thread-message";
import { getApprovalIds } from "../message/get-approval-ids";
import type { Utils } from "./conversation-engine";
import { holdBackCard, isNewCard, whenCardsStill } from "./thread-signals";

/** After this it is shown as it is, and says itself that it loads. */
const MAX_LOAD_MS = 2_000;
const MAX_LOGO_MS = 400;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Holds a request that comes in back until all of its card can be drawn. So it
 * arrives complete, and in its final height.
 */
export class CardLoads {
  private readonly loads = new Map<string, "loading" | "ready">();

  /** Every change makes a new list, so these don't have to be looked at again. */
  private readonly whole = new WeakSet<ThreadPart[]>();

  constructor(
    private readonly getUtils: () => Utils,
    private readonly onReady: () => void,
  ) {}

  isWaitedFor(): boolean {
    return [...this.loads.values()].includes("loading");
  }

  /** How many of these parts can be shown now. */
  countReady(parts: ThreadPart[]): number {
    if (this.whole.has(parts)) return parts.length;
    const first = parts.findIndex(
      (part) =>
        part.type === "dynamic-tool" &&
        // Each of them, so that they load at the same time
        getApprovalIds(part).filter((id) => !this.isReady(id)).length > 0,
    );
    if (first !== -1) return first;
    this.whole.add(parts);
    return parts.length;
  }

  private isReady(id: string): boolean {
    const state = this.loads.get(id);
    if (state) return state === "ready";
    if (!isNewCard(id)) return true;
    this.loads.set(id, "loading");
    holdBackCard(id, true);
    void Promise.race([this.load(id), wait(MAX_LOAD_MS)])
      .then(whenCardsStill)
      .then(() => {
        this.loads.set(id, "ready");
        holdBackCard(id, false);
        this.onReady();
      });
    return false;
  }

  private async load(id: string): Promise<void> {
    try {
      const { app } = await this.getUtils().assistant.getApproval.fetch({ id });
      if (app.logo) await Promise.race([loadLogo(app.logo), wait(MAX_LOGO_MS)]);
    } catch {
      // The card says so, and can try again
    }
  }
}
