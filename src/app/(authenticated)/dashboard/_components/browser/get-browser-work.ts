import { z } from "zod";
import type { ThreadPart } from "~/server/api/routers/conversation/thread-message";

/** What a reply did in the browser, which one card shows. */
export interface BrowserWork {
  /** The part of its first step, where the card stands. */
  index: number;
  callIds: string[];
  /** False for a crew member's task, which may not have used it at all. */
  isCertain: boolean;
  /** Whether a step has come back, so there is or was a page. */
  hasBegun: boolean;
  /** Whether a step, or a crew member, is at it right now. */
  isUnderWay: boolean;
  /** The last address that was asked for, until a picture says where it ended. */
  url: string | null;
  /** What only the user can do there, if the work ended with that. */
  handOver: { reason: string; session: string | null } | null;
}

const address = z.object({ url: z.string().url() });
const request = z.object({ reason: z.string().min(1) });
const held = z.object({ status: z.literal("approval_required") });
const handedOver = z.object({
  handedOver: z.literal(true),
  session: z.string(),
});

const cache = new WeakMap<ThreadPart[], { work: BrowserWork | null }>();

/** The same object for as long as the parts are the same. */
export function getBrowserWork(parts: ThreadPart[]): BrowserWork | null {
  let known = cache.get(parts);
  if (!known) {
    known = { work: findBrowserWork(parts) };
    cache.set(parts, known);
  }
  return known.work;
}

function findBrowserWork(parts: ThreadPart[]): BrowserWork | null {
  let work: BrowserWork | null = null;
  for (const [index, part] of parts.entries()) {
    if (part.type !== "dynamic-tool") continue;
    const { toolName, toolCallId, input, output, state, effect } = part;
    const isCrew = toolName === "delegate";
    if (!isCrew && !toolName.startsWith("browser_")) continue;
    // The request has a card of its own, and nothing happened yet.
    const isHeld = effect === "held" || held.safeParse(output).success;
    if (isHeld || effect === "skipped") continue;

    const isOpen = state === "input-streaming" || state === "input-available";
    const reason = request.safeParse(input).data?.reason;
    const answer = handedOver.safeParse(output).data;
    const previous: BrowserWork = work ?? {
      index,
      callIds: [],
      isCertain: false,
      hasBegun: false,
      isUnderWay: false,
      url: null,
      handOver: null,
    };
    work = {
      // Where its own work is, and not where the crew was asked
      index: previous.isCertain || isCrew ? previous.index : index,
      callIds: isCrew ? previous.callIds : [...previous.callIds, toolCallId],
      isCertain: previous.isCertain || !isCrew,
      hasBegun: previous.hasBegun || (!isCrew && !isOpen),
      isUnderWay: previous.isUnderWay || isOpen,
      url: address.safeParse(input).data?.url ?? previous.url,
      handOver:
        toolName === "browser_hand_over" && reason && answer
          ? { reason, session: answer.session }
          : null,
    };
  }
  return work;
}
