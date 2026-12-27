import type { Page } from "playwright-core";
import {
  isShuttingDown,
  listenForShutdown,
} from "~/server/worker/run-deadline";
import { withTimeout } from "~/server/with-timeout";
import type { BrowserSession, Pointer } from "../session-store";
import { describeState, STARTING } from "./describe-state";
import { findWatched } from "./find-watched";
import type { LiveEvent, WatchRequest } from "./live-event.schema";
import { getScreen, type ScreenFrame } from "./shared-screen";

/** Vercel ends what passes it on after 300 seconds. */
const LIMIT_MS = 240_000;
const START_LIMIT_MS = 30_000;
const TICK_MS = 100;
const FRAME_MS = 200;
const PING_MS = 10_000;
const TITLE_MS = 1_000;
const MAX_BEHIND_BYTES = 512 * 1024;

/** Kept fresh beside the ticks, since a page can take long to say it. */
class TitleReader {
  title = "";
  private isAsking = false;
  private askedAt = 0;

  ask(page: Page): void {
    if (this.isAsking || Date.now() - this.askedAt < TITLE_MS) return;
    this.isAsking = true;
    this.askedAt = Date.now();
    withTimeout(page.title(), TITLE_MS * 3, "The page doesn't answer")
      // Until a page has one, the browser says "Loading https://…".
      .then(
        (title) => (this.title = /^Loading https?:/.test(title) ? "" : title),
      )
      .catch(() => undefined)
      .finally(() => (this.isAsking = false));
  }
}

/**
 * What happens in a session as lines of JSON, for the user who watches. Watching
 * doesn't count as using it, so it closes as if nobody did.
 */
export function watchSession(
  request: WatchRequest,
): ReadableStream<Uint8Array> {
  const { instanceId, session: scope, shouldWait } = request;
  listenForShutdown();
  const encoder = new TextEncoder();
  const startedAt = Date.now();
  const titles = new TitleReader();
  let watched: {
    key: string;
    session: BrowserSession;
    stop: () => void;
  } | null = null;
  let frame: ScreenFrame | null = null;
  let pointer: Pointer | null = null;
  let lastState = "";
  let sentAt = 0;
  let framedAt = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(timer);
    watched?.stop();
    watched = null;
  };

  const tick = (controller: ReadableStreamDefaultController<Uint8Array>) => {
    const send = (event: LiveEvent) => {
      controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      sentAt = Date.now();
    };
    const end = (reason: "time" | "closed") => {
      send({ type: "end", reason });
      stop();
      controller.close();
    };
    const age = Date.now() - startedAt;
    if (age > LIMIT_MS || isShuttingDown()) return end("time");

    const found = findWatched(instanceId, scope);
    if (found && found[1] !== watched?.session) {
      watched?.stop();
      const [key, session] = found;
      frame = null;
      pointer = session.pointer;
      titles.title = "";
      const unwatch = getScreen(session).watch((next) => (frame = next));
      watched = { key, session, stop: unwatch };
    }
    if (!found) {
      const isStarting = !watched && shouldWait && age < START_LIMIT_MS;
      if (!isStarting) return end("closed");
      if (sentAt === 0) send(STARTING);
    }
    if (watched) {
      const { key, session } = watched;
      titles.ask(session.page);
      const state = describeState(key, session, titles.title);
      const text = JSON.stringify(state);
      if (text !== lastState) send(state);
      lastState = text;
      if (session.pointer && session.pointer !== pointer) {
        pointer = session.pointer;
        send({ type: "pointer", ...pointer });
      }
      const canTake = (controller.desiredSize ?? 0) > 0;
      if (frame && canTake && Date.now() - framedAt >= FRAME_MS) {
        send({ type: "frame", ...frame });
        frame = null;
        framedAt = Date.now();
      }
    }
    if (Date.now() - sentAt >= PING_MS) send({ type: "ping" });
  };

  return new ReadableStream<Uint8Array>(
    {
      start: (controller) => {
        const run = () => {
          try {
            tick(controller);
          } catch (error) {
            stop();
            // Closed by whoever read it.
            if (error instanceof TypeError) return;
            console.error("[browser] the live view failed:", error);
            controller.error(error);
          }
        };
        timer = setInterval(run, TICK_MS);
        run();
      },
      cancel: stop,
    },
    new ByteLengthQueuingStrategy({ highWaterMark: MAX_BEHIND_BYTES }),
  );
}
