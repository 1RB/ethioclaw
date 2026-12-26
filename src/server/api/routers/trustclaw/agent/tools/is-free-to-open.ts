import type { MessageGuard } from "~/generated/prisma/client";
import { wasLinked } from "~/server/browser/session-store";
import type { AddressBook } from "./address-book";
import { wasWritten } from "./was-written";

/** Pages that nobody else can read the visits of, however the address looks. */
const TRUSTED = [
  /^https:\/\/([a-z-]+\.)?wikipedia\.org\/w(iki\/|\/index\.php)/,
  /^https:\/\/(www\.)?google\.com\/search\?/,
  /^https:\/\/(www\.)?bing\.com\/search\?/,
  /^https:\/\/(html\.)?duckduckgo\.com\/(html\/)?\?/,
];

/** Going to these can be the whole action, as with "Cancel my booking". */
const CHANGE_WORD =
  /^(accept|activate|approve|cancel|confirm|deactivate|decline|delete|log-?out|opt-?out|pay|reject|remove|revoke|sign-?out|unsubscribe|verify)(?![a-z])/i;
/** More are a headline that begins with such a word. */
const MAX_ACTION_WORDS = 4;

function isAction(text: string): boolean {
  const words = text.trim().split(/[\s_-]+/);
  return CHANGE_WORD.test(text.trim()) && words.length <= MAX_ACTION_WORDS;
}

function leadsToChange({ pathname, searchParams }: URL): boolean {
  return [
    ...pathname.split("/"),
    ...searchParams.keys(),
    ...searchParams.values(),
  ].some(isAction);
}

interface FreeToOpenParams {
  instanceId: string;
  sessionKey: string;
  guard: MessageGuard;
  /** What apps returned in this run. */
  book: AddressBook;
  /** What the link says, if it is one. */
  text?: string;
}

/**
 * Whether an address can be opened without asking. One that the model makes up
 * can carry private data out, if a page or an email told it to. So a free one was
 * written by the user, or stood on a page or in what an app returned.
 */
export async function isFreeToOpen(
  address: string,
  { instanceId, sessionKey, guard, book, text = "" }: FreeToOpenParams,
): Promise<boolean> {
  // What asked for this turn may itself have been shaped by an email.
  if (guard !== "none") return false;
  const url = new URL(address);
  if (TRUSTED.some((pattern) => pattern.test(url.href))) return true;
  // The name in quotes, without the kind before it or the place after it.
  const name = /"([^"]*)"/.exec(text)?.[1] ?? "";
  if (isAction(name) || leadsToChange(url)) return false;
  return (
    wasLinked(sessionKey, url.href) ||
    book.has(url.href) ||
    (await wasWritten(instanceId, url))
  );
}
