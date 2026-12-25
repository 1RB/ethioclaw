import { z } from "zod";
import type { SendAction } from "~/server/api/routers/conversation/send-message.schema";
import { getStarter, type StarterKey } from "./starters";

const KEY = "ethioclaw:first-message";
/**
 * In the address that hello leads back to, with the id of the message they
 * pressed Send for. Only this browser knows that id, so it is their wish.
 */
export const SEND_FIRST_PARAM = "send";
const MAX_AGE_MS = 60 * 60_000;

const firstMessage = z.object({
  /** Becomes the id of the message, so it is stored once however often it is sent. */
  id: z.string().uuid(),
  /** What is in the field. */
  text: z.string(),
  /** The suggestion that was tapped. It goes before `text`, which stays in the field. */
  start: z
    .string()
    .nullable()
    .transform((key) => getStarter(key)?.key ?? null),
  /** The user who pressed the button to send it. Null means nobody did. */
  confirmedFor: z.string().nullable(),
  at: z.number(),
});
export type FirstMessage = z.infer<typeof firstMessage>;

/** For when storage is blocked. It lasts through the sign-up, not a reload. */
let memory: FirstMessage | null = null;

function readStored(): FirstMessage | null {
  try {
    const parsed = firstMessage.safeParse(
      JSON.parse(sessionStorage.getItem(KEY) ?? "null"),
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function write(message: FirstMessage): void {
  memory = message;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(message));
  } catch {
    // Kept in memory
  }
}

/** Forgets it. Call it once the thread has it, and when someone logs out. */
export function clearFirstMessage(): void {
  memory = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was kept
  }
}

/** What someone wrote before they had an account, for up to an hour. */
export function readFirstMessage(): FirstMessage | null {
  const message = memory ?? readStored();
  if (!message) return null;
  if (Date.now() - message.at <= MAX_AGE_MS) return message;
  clearFirstMessage();
  return null;
}

/** True if another page has used it since. The browser can bring an old page back. */
export function isFirstMessageStale(): boolean {
  if (!memory) return false;
  try {
    return sessionStorage.getItem(KEY) === null;
  } catch {
    return false;
  }
}

/** The words that would be sent: those of the suggestion, or what they typed. */
export function getFirstMessageText({ text, start }: FirstMessage): string {
  return (getStarter(start)?.text ?? text).trim();
}

interface FirstMessageChange {
  text?: string;
  start?: StarterKey | null;
}

/**
 * Keeps a change, and what isn't named as it was. `{ text }` while they type,
 * `{ text, start: null }` when they press Send, `{ start }` for a suggestion.
 * Nobody has agreed to send it yet. Never put the text in an address.
 */
export function saveFirstMessage(change: FirstMessageChange): void {
  const current = readFirstMessage();
  const isReusable = current !== null && current.confirmedFor === null;
  const next: FirstMessage = {
    id: isReusable ? current.id : crypto.randomUUID(),
    text: change.text ?? current?.text ?? "",
    start: change.start === undefined ? (current?.start ?? null) : change.start,
    confirmedFor: null,
    at: Date.now(),
  };
  if (getFirstMessageText(next)) write(next);
  else clearFirstMessage();
}

/**
 * Allows the thread of this user to send it. Only for the account panel, after
 * the server accepted the sign-up or sign-in that was pressed there.
 */
export function confirmFirstMessage(userId: string): void {
  const message = readFirstMessage();
  if (message) write({ ...message, confirmedFor: userId, at: Date.now() });
}

/** The same after signing in with hello, which leads to a new page. */
export function confirmFirstMessageFromAddress(userId: string): void {
  const url = new URL(window.location.href);
  const id = url.searchParams.get(SEND_FIRST_PARAM);
  if (id === null) return;
  url.searchParams.delete(SEND_FIRST_PARAM);
  window.history.replaceState(window.history.state, "", url);
  if (readFirstMessage()?.id === id) confirmFirstMessage(userId);
}

/**
 * For when the panel is closed, and before signing in anywhere else. What they
 * typed stays, a tapped suggestion doesn't.
 */
export function cancelFirstMessage(): void {
  const message = readFirstMessage();
  if (!message) return;
  if (message.text.trim()) {
    // A new id, so that a sign-in with hello that goes on doesn't send it
    write({
      ...message,
      id: crypto.randomUUID(),
      start: null,
      confirmedFor: null,
    });
  } else {
    clearFirstMessage();
  }
}

export type FirstMessageStep =
  | { type: "none" }
  /** Put it in the field and leave sending to them. */
  | { type: "fill"; text: string }
  | {
      type: "send";
      id: string;
      text: string;
      /** Typed before they tapped a suggestion instead. It goes in the field. */
      draft: string;
      action?: SendAction;
    };

interface OpenedThread {
  userId: string;
  /** Every message of theirs that is loaded or waits to be sent. */
  ownMessageIds: string[];
  /** There are older messages that aren't loaded. */
  hasOlder: boolean;
}

/**
 * What the thread does with it once its history has loaded. It is sent only if
 * this very user pressed the button for it and never wrote here before. Call
 * `clearFirstMessage` after acting on the answer, whatever it is.
 */
export function resolveFirstMessage({
  userId,
  ownMessageIds,
  hasOlder,
}: OpenedThread): FirstMessageStep {
  const message = readFirstMessage();
  if (!message || ownMessageIds.includes(message.id)) return { type: "none" };
  const { id, start, confirmedFor } = message;
  // Someone else's words
  if (confirmedFor !== null && confirmedFor !== userId) return { type: "none" };

  const text = getFirstMessageText(message);
  if (!text) return { type: "none" };
  if (confirmedFor === null || ownMessageIds.length > 0 || hasOlder) {
    return { type: "fill", text };
  }
  const toolkit = getStarter(start)?.needsApp;
  return {
    type: "send",
    id,
    text,
    draft: start ? message.text.trim() : "",
    ...(toolkit && { action: { type: "needs_app", toolkit } }),
  };
}
