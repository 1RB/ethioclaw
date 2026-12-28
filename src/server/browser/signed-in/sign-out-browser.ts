import { db } from "~/server/clients/db";
import { askBrowser, canBrowse } from "../ask-browser";
import { signOutOf } from "./merge-state";
import { changeState } from "./stored-state";

/**
 * Forgets the sign-in of a site, or all of them. False if a browser that is open
 * right now couldn't be told. It never stores what it still has, and closes after
 * a while without use.
 */
export async function signOutBrowser(
  instanceId: string,
  site: string | null,
): Promise<boolean> {
  // First, so that nothing brings it back while the browser is told.
  await db.$transaction((tx) =>
    changeState(tx, instanceId, (state) => signOutOf(state, site)),
  );
  if (!canBrowse()) return true;
  const reply = await askBrowser({ action: "signOut", instanceId, site });
  return reply?.status === "done";
}
