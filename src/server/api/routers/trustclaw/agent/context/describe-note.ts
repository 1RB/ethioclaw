import { CONNECT_APP_NAMES } from "~/lib/connect-app";
import type { ReplyRecord } from "../../../conversation/thread-message";
import type { NoteReason } from "../conversation/note-reason.schema";

export interface NoteFacts {
  /** What the turn did so far. Null for a turn that nothing is known about. */
  records: ReplyRecord[];
  /** The text of the message it is about, as it is now. */
  currentText: string | null;
  /** The title and state of each request of the reply. */
  requests: Array<{ title: string; status: string }>;
  /** Whether the assistant is to answer this note now. */
  isOpen: boolean;
  /** Whether the message it is about was declined, so its text stays out. */
  isLeftOut: boolean;
}

function joinTexts(items: ReplyRecord["done"]): string {
  return items.map(({ text }) => text).join("; ");
}

/** What was done, what failed and what nobody knows, from stored results. */
function describeRecords(records: ReplyRecord[], doneLabel: string): string[] {
  const done = records.flatMap((record) => record.done);
  const failed = records.flatMap((record) => record.failed);
  const uncertain = records.flatMap((record) => record.uncertain);
  return [
    `${doneLabel}: ${done.length > 0 ? joinTexts(done) : "nothing"}.`,
    ...(failed.length > 0 ? [`Didn't go through: ${joinTexts(failed)}.`] : []),
    ...(uncertain.length > 0
      ? [
          `Nobody knows whether this went through: ${joinTexts(uncertain)}. Check before doing it again.`,
        ]
      : []),
  ];
}

/** What a note of the app says to the model, worked out when it is read. */
export function describeNote(reason: NoteReason, facts: NoteFacts): string {
  const { records, currentText, requests, isOpen, isLeftOut } = facts;
  const lines = (parts: string[], instruction: string) =>
    [...parts, ...(isOpen ? [instruction] : [])].join("\n");

  switch (reason.type) {
    case "approvals_decided":
    case "approval_decided":
      return lines(
        [
          "They decided on a card. The requests that were made with it now:",
          ...requests.map(({ title, status }) => `- ${title}: ${status}`),
        ],
        "Carry on with what is left of their request. Don't repeat anything that was done or skipped, and leave what still waits on its card without mentioning it. If nothing is left and it went through, call acknowledge with ✅. If something failed, say so.",
      );
    case "keep_going":
      return lines(
        [
          "They tapped Keep going, because your last reply ended before it was finished.",
          ...describeRecords(records, "Already done"),
        ],
        "Carry on from there. Don't repeat what is done.",
      );
    case "edited":
      return lines(
        [
          "They edited an earlier message.",
          `Before: ${isLeftOut ? "it was declined and is left out" : `"${reason.previousText}"`}`,
          `Now: ${currentText === null ? "it was removed" : `"${currentText}"`}`,
          ...describeRecords(records, "Already done because of it"),
          "Nothing was undone.",
        ],
        "Say plainly what was already done, then offer the fix.",
      );
    case "unsent":
      return lines(
        [
          "They unsent an earlier message.",
          ...describeRecords(records, "Already done because of it"),
          "Nothing was undone.",
        ],
        "Don't do anything more of it. Answer what is left of their other messages, or say in one sentence what was already done.",
      );
    case "reaction":
      return reason.emoji === "❓"
        ? lines(
            [
              `They reacted ❓ to your message: "${currentText ?? ""}"`,
              "They are asking you to explain or check it.",
            ],
            "Do that. Check the facts again if you can.",
          )
        : lines(
            [
              `They reacted ${reason.emoji} to your message: "${currentText ?? ""}"`,
              "That answers your question with yes.",
            ],
            "Go on with exactly what you asked.",
          );
    case "app_connected":
      return lines(
        [`They connected ${CONNECT_APP_NAMES[reason.toolkit]}.`],
        "Carry on with the message that the button answered, and with nothing older. Skip anything answered since. For a catch-up on email: read today's email with one narrow read, or the last three days if today has none. Say how many you looked at, then the one that most needs them and why. Add suggest_action for at most two. If nothing needs them, say so. Answer in text, without brief_publish.",
      );
  }
}
