import type { MessageGuard } from "~/generated/prisma/client";
import type { AiBudget } from "~/server/api/routers/trustclaw/ai-limit/ai-budget";
import { BrowserError } from "./browser-error";
import type { ElementDescription } from "./describe-element";
import { needsOwnApproval } from "./judge-press";
import { readSurroundings } from "./read-surroundings";
import { withSession, type BrowserSession } from "./session-store";
import { isSiteAllowed } from "./site-permission";

export type SiteTarget = Pick<
  ElementDescription,
  "handle" | "origin" | "text" | "tag" | "type"
>;

/** A tick or a choice can do more than a text that isn't sent. */
const takesText = ({ tag, type }: SiteTarget) =>
  tag === "textarea" ||
  (tag === "input" && !["checkbox", "radio", "file"].includes(type));

interface SiteAction {
  /** Of the browser session, see `getSessionKey`. */
  key: string;
  guard: MessageGuard;
  budget: AiBudget;
  /**
   * "type" only puts text into fields. Anything that presses, chooses, ticks,
   * sends or drops something is "press", and so is a key such as Enter. A "type"
   * into something that isn't a text field counts as "press".
   */
  kind: "type" | "press";
  /**
   * The elements it is about, as they are now, from `describeElement` or from the
   * point on the page. For Enter, the field that has the focus.
   */
  locate: (session: BrowserSession) => Promise<SiteTarget[]>;
  /**
   * What is drawn around the place, for something the page has no words for. Null
   * if it has.
   */
  draw?: (session: BrowserSession) => Promise<Buffer | null>;
}

/**
 * Whether an action in the browser can run without asking, because the user
 * approved one on the same site in this browser session within the last hour.
 * Every tool that changes something on a page can use it. What pays, deletes,
 * moves money or reaches other people always asks, and so does whatever isn't
 * clear. Never throws.
 */
export async function isCoveredBySite({
  key,
  guard,
  budget,
  kind,
  locate,
  draw,
}: SiteAction): Promise<boolean> {
  // What asked for this turn may have been shaped by an email.
  if (guard === "strict") return false;
  try {
    const found = await withSession(
      key,
      { canCreate: false },
      async (session) => {
        const { origin } = new URL(session.page.url());
        if (!isSiteAllowed(session, origin)) return null;
        const targets = await locate(session);
        // A frame of another site, such as a payment form, is not this site.
        const isHere = targets.every((target) => target.origin === origin);
        if (targets.length === 0 || !isHere) return null;
        const isTyping = kind === "type" && targets.every(takesText);
        return {
          elements: targets.map(({ text }) => text),
          picture: isTyping ? null : ((await draw?.(session)) ?? null),
          surroundings: isTyping
            ? null
            : await readSurroundings(
                session,
                targets.map(({ handle }) => handle),
              ),
        };
      },
    );
    if (!found) return false;
    const { elements, surroundings, picture } = found;
    return (
      surroundings === null ||
      !(await needsOwnApproval(elements, surroundings, budget, picture))
    );
  } catch (error) {
    if (!(error instanceof BrowserError)) {
      console.error("[browser] checking the site failed:", error);
    }
    return false;
  }
}
