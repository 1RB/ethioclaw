import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "../browser-error";
import { getSiteOfUrl } from "../get-site";
import { asksForPassword } from "../judge-password";
import { describeState } from "../live/describe-state";
import {
  continueInChat,
  findSession,
  getSessionKey,
  giveControl,
  hasUserControl,
  type BrowserSession,
} from "../session-store";
import { closeSite } from "../signed-in/close-site";
import { keepStateSoon } from "../signed-in/keep-state";
import { endTyping } from "../user-typing";
import { actAsUser } from "./act-as-user";
import type { ControlReply, ControlRequest } from "./control.schema";

/** For what the assistant is in the middle of. It begins nothing new then. */
const FINISH_LIMIT_MS = 5_000;
const ACT_LIMIT_MS = 40_000;
const CHECK_MS = 2_000;
const FAILED = "The page didn't take that.";

/** One after the other, apart from what the assistant does. */
const queues = new WeakMap<BrowserSession, Promise<unknown>>();

/** Until the assistant's last touch is over, so that they never act at once. */
async function waitForAssistant(session: BrowserSession): Promise<void> {
  session.finishing ??= withTimeout(
    session.queue,
    FINISH_LIMIT_MS,
    "Still busy",
  ).then(
    () => undefined,
    () => undefined,
  );
  await session.finishing;
  session.finishing = null;
}

async function describe(
  key: string,
  session: BrowserSession,
): Promise<ControlReply> {
  const title = await withTimeout(
    session.page.title(),
    CHECK_MS,
    "The page doesn't answer",
  ).catch(() => "");
  return { status: "done", state: describeState(key, session, title) };
}

/** Whether they got in where they typed a password. */
async function noteSignIns({
  page,
  passwordSites,
  storage,
}: BrowserSession): Promise<void> {
  const isAsked = await withTimeout(
    asksForPassword(page),
    CHECK_MS,
    "The page doesn't answer",
  ).catch(() => true);
  const here = getSiteOfUrl(page.url());
  for (const site of passwordSites) {
    if (site !== here || !isAsked) storage.signedIn.add(site);
  }
  passwordSites.clear();
}

/** Does something with a browser of this process for the user. */
export async function controlSession(
  request: ControlRequest,
): Promise<ControlReply> {
  if (request.action === "signOut") {
    await closeSite(request.instanceId, request.site);
    return { status: "done", state: null };
  }
  const key = getSessionKey(request.instanceId, request.session);
  const session = findSession(key);
  if (!session) return { status: "closed" };

  switch (request.action) {
    case "takeOver": {
      giveControl(session);
      await waitForAssistant(session);
      session.doing = null;
      return describe(key, session);
    }
    case "act": {
      if (!hasUserControl(session)) return { status: "not_yours" };
      giveControl(session);
      const acting = Promise.all([queues.get(session), session.finishing]).then(
        () =>
          withTimeout(
            actAsUser(session, request.steps),
            ACT_LIMIT_MS,
            "The page hangs",
          ),
      );
      queues.set(
        session,
        acting.catch(() => undefined),
      );
      try {
        await acting;
      } catch (error) {
        // Never logged, since the error can quote what they typed.
        return {
          status: "failed",
          message: error instanceof BrowserError ? error.message : FAILED,
        };
      }
      return describe(key, session);
    }
    case "handBack": {
      await queues.get(session);
      endTyping(session);
      session.picker = null;
      await noteSignIns(session);
      session.controlUntil = 0;
      session.asked = null;
      session.usedAt = Date.now();
      // It goes on in the conversation, whoever opened the page.
      continueInChat(key, true);
      keepStateSoon(session);
      return describe(key, session);
    }
  }
}
