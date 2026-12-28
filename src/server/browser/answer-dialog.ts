import type { Dialog } from "playwright-core";
import { hideOnPage } from "./hide-on-page";
import { hasUserControl, type BrowserSession } from "./session-store";

const MAX_CHARS = 500;
const MAX_KEPT = 5;

/** A window of the browser itself that a page opened, such as "Are you sure?". */
export interface PageDialog {
  says: string;
  answer: "OK" | "Cancel";
}

/**
 * A page waits for these, so they are answered at once. What it asks the assistant
 * gets a no, unless exactly that question was approved. The user pressed the button
 * themselves, and the picture they watch doesn't show it.
 */
export async function answerDialog(
  session: BrowserSession,
  dialog: Dialog,
): Promise<void> {
  const type = dialog.type();
  // Without what the user typed privately, since it can be stored with a request.
  const says = hideOnPage(session, dialog.message().slice(0, MAX_CHARS));
  const { press } = session;
  const isAccepted =
    type === "alert" ||
    type === "beforeunload" ||
    (type === "confirm" && says === press?.confirms) ||
    (type === "confirm" && hasUserControl(session));
  if (type !== "beforeunload") {
    session.dialogs = [
      ...session.dialogs,
      {
        says,
        answer: isAccepted ? ("OK" as const) : ("Cancel" as const),
      },
    ].slice(-MAX_KEPT);
  }
  if (type === "confirm" && !isAccepted && press) {
    session.refused = { element: press.element, says };
  }
  await (isAccepted ? dialog.accept() : dialog.dismiss()).catch(
    () => undefined,
  );
}
