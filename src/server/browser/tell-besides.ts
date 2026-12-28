import { hideOnPage } from "./hide-on-page";
import type { BrowserSession } from "./session-store";

/** Then the assistant hears that it still loads. */
const WAIT_MS = 20_000;

/** What the pages did besides what they show, which is told once. */
export async function tellBesides(
  session: BrowserSession,
): Promise<Record<string, unknown>> {
  const { downloads, dialogs } = session;
  if (downloads.length > 0) {
    await Promise.race([
      Promise.all(downloads.map(({ done }) => done)),
      new Promise((resolve) => setTimeout(resolve, WAIT_MS)),
    ]);
  }
  const told = [...downloads];
  // The same list goes on, since a download that starts now is added to it.
  downloads.splice(
    0,
    downloads.length,
    ...told.filter(({ result }) => result === null),
  );
  session.dialogs = [];
  const tabs = session.context.pages().length;
  return {
    ...(tabs > 1 && { tabs: `${tabs} are open, see browser_tabs` }),
    ...(told.length > 0 && {
      downloads: told.map(({ name, result }) =>
        result === null
          ? { name, status: "still downloading, look again in a moment" }
          : "error" in result
            ? { name, ...result }
            : result,
      ),
    }),
    ...(dialogs.length > 0 && {
      dialogs: dialogs.map(({ says, answer }) => ({
        // Hidden here, since they may have typed it only after that.
        says: hideOnPage(session, says),
        answer,
      })),
    }),
  };
}
