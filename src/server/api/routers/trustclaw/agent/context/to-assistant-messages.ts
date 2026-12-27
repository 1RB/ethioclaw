import { CONNECT_APP_NAMES } from "~/lib/connect-app";
import type { StoredPart } from "../stored-content.schema";
import { getRunStatus, type RunStatus } from "../run-status";
import type { ReconstructedMessage } from "../types";
import type { ContextRow } from "./load-context-rows";
import { toHistoryInput } from "./to-history-input";
import { toHistoryOutput, type Approvals } from "./to-history-output";

type AssistantMessage = Extract<ReconstructedMessage, { role: "assistant" }>;
type AssistantPart = Exclude<AssistantMessage["content"], string>[number];
type ToolMessage = Extract<ReconstructedMessage, { role: "tool" }>;

const RUN_NOTES: Record<Exclude<RunStatus, "complete">, string> = {
  running: "[This reply is still being worked on in another run.]",
  stopped: "[This reply was stopped before it was finished.]",
  failed: "[This reply broke off with an error before it was finished.]",
  superseded:
    "[This reply ended early to take in a newer message. What it hadn't finished is still open.]",
};

/** In its own words, the model could take it for something to say again. */
const LIMIT_NOTE =
  "[A limit was reached here, so the app ended this reply. What wasn't answered or finished is still open if they ask for it again.]";

const DECLINED_NOTE = "[This reply was ended by a safety check.]";

/** A stored reply as the model said it, with each call followed by its result. */
export function toAssistantMessages(
  row: Pick<ContextRow, "runStatus" | "heartbeatAt">,
  parts: StoredPart[],
  approvals: Approvals,
): ReconstructedMessage[] {
  const messages: ReconstructedMessage[] = [];
  let content: AssistantPart[] = [];
  let results: ToolMessage["content"] = [];

  const flush = () => {
    if (content.length > 0) messages.push({ role: "assistant", content });
    if (results.length > 0) messages.push({ role: "tool", content: results });
    content = [];
    results = [];
  };
  const addText = (text: string) => {
    if (!text) return;
    if (results.length > 0) flush();
    const last = content.at(-1);
    // Some providers join neighbouring texts without anything between them.
    if (last?.type === "text") last.text += `\n\n${text}`;
    else content.push({ type: "text", text });
  };

  const isDeclined = parts.some(
    (part) => part.type === "text" && part.isDeclined,
  );
  for (const part of parts) {
    if (part.type === "text" && isDeclined) {
      // What it had written stays out, like the message it answered.
      if (part.isDeclined) addText(DECLINED_NOTE);
    } else if (part.type === "text") {
      addText(part.isLimitNotice ? LIMIT_NOTE : part.text);
    }
    if (part.type === "connect_card") {
      addText(
        `[The app showed a button here to connect ${CONNECT_APP_NAMES[part.toolkit]}.]`,
      );
    }
    if (part.type !== "dynamic-tool") continue;
    const { toolCallId, toolName } = part;
    const input = toHistoryInput(part);
    content.push({ type: "tool-call", toolCallId, toolName, input });
    results.push({
      type: "tool-result",
      toolCallId,
      toolName,
      output: toHistoryOutput(part, approvals),
    });
  }
  const status = getRunStatus(row);
  if (status !== "complete") addText(RUN_NOTES[status]);
  else if (messages.length === 0 && content.length === 0) addText("(empty)");
  flush();
  return messages;
}
