import { getSiteOfUrl } from "../get-site";
import { listSessions } from "../session-store";
import { keepState } from "./keep-state";
import { getRevision, leaveOutSite } from "./merge-state";
import { readStorage } from "./read-storage";
import { loadState } from "./stored-state";

/**
 * Signs the open browsers of an assistant out of a site, or of all. What is stored
 * is changed by whoever calls this, before.
 */
export async function closeSite(
  instanceId: string,
  site: string | null,
): Promise<void> {
  const revision = getRevision(await loadState(instanceId));
  const sessions = new Set(listSessions(instanceId).map(([, open]) => open));
  for (const session of sessions) {
    const { context, storage } = session;
    // What it signed in to elsewhere is stored first.
    await keepState(session);
    const left = leaveOutSite(await readStorage(context), site);
    await context.setStorageState(left);
    storage.base = left;
    storage.revision = revision;
    if (site === null) {
      storage.signedIn.clear();
      storage.visited.clear();
    } else {
      storage.signedIn.delete(site);
      storage.visited.delete(site);
    }
    // Such a page would still show what it showed before.
    for (const page of context.pages()) {
      if (site === null || getSiteOfUrl(page.url()) === site) {
        page.goto("about:blank").catch(() => undefined);
      }
    }
  }
}
