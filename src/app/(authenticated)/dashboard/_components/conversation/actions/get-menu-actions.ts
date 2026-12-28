import moment from "moment";
import {
  EDIT_WINDOW_MS,
  type ThreadToolPart,
} from "~/server/api/routers/conversation/thread-message";
import type { BubbleTarget, ComposerUi, ThreadItem } from "../contract";
import { getTargetFiles } from "../files/get-target-files";
import { canReplyTo } from "./can-respond";
import { getBubbleText } from "./get-bubble-text";

export type MenuAction =
  | "answer"
  | "resend"
  | "reply"
  | "copy"
  | "download"
  | "edit"
  | "text"
  | "request"
  | "versions"
  | "steps"
  | "retry"
  | "unsend"
  | "delete"
  | "discard";

/** They only steer the conversation, so they aren't something the assistant did. */
const HIDDEN_TOOLS: ThreadToolPart["toolName"][] = [
  "acknowledge",
  "react",
  "withdraw_request",
  "approve_request",
];

/** Text only, and never one that was already taken back. */
export function canEdit(message: ThreadItem, now: Date): boolean {
  if (message.role !== "user" || !canReplyTo(message)) return false;
  if (getBubbleText(message, { bubbleKey: "" }).trim() === "") return false;
  return (
    message.editable === "always" ||
    (message.editable === "recent" &&
      moment(message.createdAt)
        .add(EDIT_WINDOW_MS, "milliseconds")
        .isAfter(now))
  );
}

/** What the menu offers for a bubble: only what applies, in the order shown. */
export function getMenuActions(
  message: ThreadItem,
  target: BubbleTarget,
  input: NonNullable<ComposerUi["menu"]>["input"],
  now: Date,
  /** The day's limit is reached, so nothing gets an answer. */
  isClosed: boolean,
): MenuAction[] {
  if (message.unsent) return [];

  const isMine = message.role === "user";
  const hasText =
    !target.approvalId &&
    !target.fileId &&
    getBubbleText(message, target).trim() !== "";
  const { delivery } = message;
  const isUnsaved = delivery !== null && delivery !== "sent";
  const didWork = message.parts.some(
    (part) =>
      part.type === "dynamic-tool" && !HIDDEN_TOOLS.includes(part.toolName),
  );

  const offers: Array<[MenuAction, boolean]> = [
    ["answer", !isClosed && message.unanswered],
    [
      "resend",
      !isClosed && (delivery === "failed" || delivery === "held_back"),
    ],
    ["reply", !isClosed && canReplyTo(message)],
    ["copy", hasText],
    // Several are saved one by one, from where they are shown large
    ["download", getTargetFiles(message, target).length === 1],
    ["edit", !isClosed && canEdit(message, now)],
    // A mouse selects text in place.
    ["text", hasText && input === "touch"],
    ["request", isMine && !!message.note],
    ["versions", isMine && message.edited],
    ["steps", !isMine && didWork],
    ["retry", !isClosed && !isMine && message.retry !== null],
    ["unsend", !isUnsaved && message.removal === "unsend"],
    ["delete", !isUnsaved && message.removal === "delete"],
    ["discard", isUnsaved && delivery !== "sending"],
  ];
  return offers.flatMap(([action, isOffered]) => (isOffered ? [action] : []));
}
