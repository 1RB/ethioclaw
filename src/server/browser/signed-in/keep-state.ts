import moment from "moment";
import { db } from "~/server/clients/db";
import type { BrowserSession } from "../session-store";
import { mergeState } from "./merge-state";
import { readStorage } from "./read-storage";
import { changeState } from "./stored-state";

/** Reading it takes a moment, so it waits for a pause. */
const PAUSE_MS = 4_000;

async function keep(session: BrowserSession): Promise<void> {
  const { instanceId, context, storage } = session;
  const current = await readStorage(context);
  const visited = [...storage.visited];
  const signedIn = [...storage.signedIn];
  await db.$transaction((tx) =>
    changeState(tx, instanceId, (stored) =>
      mergeState(
        stored,
        { ...storage, visited, signedIn, current },
        moment().valueOf(),
      ),
    ),
  );
  storage.base = current;
}

/** Stores what a session is signed in to. Never throws. */
export function keepState(session: BrowserSession): Promise<void> {
  const { storage } = session;
  clearTimeout(storage.timer);
  storage.timer = undefined;
  storage.saving = storage.saving.then(() =>
    keep(session).catch((error) => {
      // The error itself can hold a cookie, so only what it says of itself.
      console.error(
        "[browser] keeping the sign-ins failed:",
        error instanceof Error ? error.name : "unknown",
      );
    }),
  );
  return storage.saving;
}

/** Does so once nothing has happened for a moment. */
export function keepStateSoon(session: BrowserSession): void {
  const { storage } = session;
  clearTimeout(storage.timer);
  storage.timer = setTimeout(() => {
    if (session.isClosed) return;
    if (session.waiting > 0) keepStateSoon(session);
    else void keepState(session);
  }, PAUSE_MS);
  storage.timer.unref();
}
