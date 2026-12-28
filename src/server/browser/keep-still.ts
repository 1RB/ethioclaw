import { db } from "~/server/clients/db";
import { hideOnPage } from "./hide-on-page";
import {
  findSession,
  hasUserControl,
  type BrowserSession,
} from "./session-store";
import { takePicture } from "./take-picture";

const PAUSE_MS = 1_500;
const QUALITY = 50;
/** Of an assistant. Older replies then show their card without a picture. */
const MAX_KEPT = 80;

const timers = new WeakMap<BrowserSession, ReturnType<typeof setTimeout>>();

async function keep(session: BrowserSession, messageId: string): Promise<void> {
  const { instanceId, page } = session;
  const address = page.url();
  if (!/^https?:/.test(address)) return;
  const { bytes, width, height } = await takePicture(session, {
    quality: QUALITY,
  });
  const still = {
    url: hideOnPage(session, address),
    title: hideOnPage(session, await page.title()),
    image: new Uint8Array(bytes),
    width,
    height,
  };
  await db.browserStill.upsert({
    where: { messageId },
    create: { messageId, instanceId, ...still },
    update: still,
  });
  const old = await db.browserStill.findMany({
    where: { instanceId },
    orderBy: { updatedAt: "desc" },
    skip: MAX_KEPT,
    select: { messageId: true },
  });
  if (old.length === 0) return;
  await db.browserStill.deleteMany({
    where: { instanceId, messageId: { in: old.map((row) => row.messageId) } },
  });
}

/** Keeps how the page looks for the card of a reply, once it came to rest. */
export function keepStillSoon(key: string, messageId: string): void {
  const session = findSession(key);
  if (!session) return;
  clearTimeout(timers.get(session));
  const timer = setTimeout(() => {
    if (session.isClosed || hasUserControl(session)) return;
    if (session.waiting > 0) return keepStillSoon(key, messageId);
    keep(session, messageId).catch((error) => {
      console.error(
        "[browser] keeping a picture failed:",
        error instanceof Error ? error.message : "unknown",
      );
    });
  }, PAUSE_MS);
  timer.unref();
  timers.set(session, timer);
}
