import type { BrowserContext } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { storageState, type StorageState } from "./browser-state.schema";

const LIMIT_MS = 8_000;

/** Some sites keep things in IndexedDB that can't be read out, or a lot of it. */
const plainOnly = new WeakSet<BrowserContext>();

/** What a context has now. Throws if the browser doesn't answer. */
export async function readStorage(
  context: BrowserContext,
): Promise<StorageState> {
  const read = async (indexedDB: boolean) =>
    storageState.parse(
      await withTimeout(
        context.storageState({ indexedDB }),
        LIMIT_MS,
        "The browser doesn't answer",
      ),
    );
  if (!plainOnly.has(context)) {
    try {
      return await read(true);
    } catch {
      plainOnly.add(context);
    }
  }
  return read(false);
}
