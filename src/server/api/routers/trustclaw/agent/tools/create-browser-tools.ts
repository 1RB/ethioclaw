import { zodSchema } from "ai";
import type { ToolExecutionOptions, ToolSet } from "ai";
import { env } from "~/env";
import {
  describeClick,
  describeFill,
  findLink,
  lookAtPage,
} from "~/server/browser/browser-actions";
import {
  clickInput,
  fillInput,
  followInput,
  handOverInput,
  historyInput,
  lookInput,
  openInput,
  tabsInput,
  uploadInput,
  type BrowserCall,
  type HandOverInput,
  type HistoryInput,
  type TabsInput,
  type TypedSecret,
  type UploadInput,
} from "~/server/browser/browser-call.schema";
import { handOver } from "~/server/browser/hand-over";
import { keepStillSoon } from "~/server/browser/keep-still";
import { goThroughHistory, switchTabs } from "~/server/browser/move-around";
import { runBrowserCall } from "~/server/browser/run-browser-call";
import { getScope, holdView } from "~/server/browser/session-store";
import { describeUpload } from "~/server/browser/upload-file";
import { findSavedLogin } from "~/server/saved-logins/find-saved-login";
import { resolveSecrets } from "~/server/saved-logins/resolve-secrets";
import type { AiBudget } from "../../ai-limit/ai-budget";
import type { GateContext } from "../approvals/gate-context";
import { toPlainRecordSafe } from "../context/build-context";
import type { AddressBook } from "./address-book";
import { createGatedBrowser } from "./browser/create-gated-browser";
import { createPictureShelf } from "./browser/create-picture-shelf";
import { createScreenTools } from "./browser/create-screen-tools";
import { orFailure } from "./browser/or-failure";
import { isFreeToOpen } from "./is-free-to-open";

/** Tells the model that they saved a login for the site, but not its password. */
async function withSavedLogin(
  instanceId: string,
  output: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  if (typeof output.url !== "string" || !URL.canParse(output.url)) {
    return output;
  }
  const saved = await findSavedLogin(instanceId, new URL(output.url).origin);
  return saved
    ? { ...output, savedLogin: { username: saved.username || "not known" } }
    : output;
}

interface BrowserToolsParams {
  context: GateContext;
  /** Stored with an approval, so that it runs where its page is open. */
  sessionKey: string;
  book: AddressBook;
  budget: AiBudget;
}

/**
 * The browser on the worker. Looking at pages is free. Whatever can change
 * something goes through the same gate as every app, described in the page's own
 * words.
 */
export function createBrowserTools({
  context,
  sessionKey,
  book,
  budget,
}: BrowserToolsParams): ToolSet {
  const { instanceId, guard, recordEffect, replyId, source } = context;
  const shelf = createPictureShelf(sessionKey);
  const run = async (call: BrowserCall, secrets?: TypedSecret[]) => {
    const { output } = await runBrowserCall(sessionKey, call, secrets);
    return withSavedLogin(instanceId, output);
  };
  const { gated, browser_ask } = createGatedBrowser({
    context,
    sessionKey,
    budget,
    run,
  });

  const finish = (toolCallId: string, output: Record<string, unknown>) => {
    keepStillSoon(sessionKey, replyId);
    return shelf.put(toolCallId, output);
  };
  const look = async (
    { toolCallId }: ToolExecutionOptions,
    work: () => Promise<Record<string, unknown>>,
  ) => {
    recordEffect(toolCallId, "read");
    return finish(toolCallId, { ...(await orFailure(work)) });
  };
  const ask = async (
    toolName: string,
    options: ToolExecutionOptions,
    describe: () => Promise<Record<string, unknown> & { view: string }>,
    tool = gated[toolName],
  ) => {
    const described = await orFailure(describe);
    if ("error" in described) {
      recordEffect(options.toolCallId, "read");
      return { ...described };
    }
    const output = toPlainRecordSafe(await tool?.execute?.(described, options));
    if (output.status === "approval_required") {
      holdView(sessionKey, described.view);
    }
    return finish(options.toolCallId, output);
  };

  const open = async (
    url: string,
    options: ToolExecutionOptions,
    text?: string,
  ) => {
    const isFree = await isFreeToOpen(url, {
      instanceId,
      sessionKey,
      guard,
      book,
      text,
    });
    if (!isFree) {
      const thought = `${text ? `Follow the ${text} to` : "Open"} ${new URL(url).host}`;
      const input = { url, thought };
      return finish(
        options.toolCallId,
        toPlainRecordSafe(await gated.browser_open?.execute?.(input, options)),
      );
    }
    return look(options, () =>
      run({ toolName: "browser_open", input: { url } }),
    );
  };

  return {
    browser_open: {
      description:
        "Open a web page and read it. Returns an outline whose elements have refs such as e12. An address of a file downloads it",
      inputSchema: zodSchema(openInput),
      execute: ({ url }: { url: string }, options) => open(url, options),
    },
    browser_look: {
      description:
        "Read the open page again, or the next part of a long one with `from`",
      inputSchema: zodSchema(lookInput),
      execute: ({ from }: { from?: number }, options) =>
        look(options, async () =>
          withSavedLogin(instanceId, await lookAtPage(sessionKey, from)),
        ),
    },
    browser_follow: {
      description: "Go where a link on the open page leads, and read that page",
      inputSchema: zodSchema(followInput),
      execute: async ({ ref }: { ref: string }, options) => {
        const link = await orFailure(() => findLink(sessionKey, ref));
        if ("error" in link) {
          recordEffect(options.toolCallId, "read");
          return link;
        }
        return open(link.url, options, link.text);
      },
    },
    browser_history: {
      description: "Go back to the page before, or forward again, and read it",
      inputSchema: zodSchema(historyInput),
      execute: (input: HistoryInput, options) =>
        look(options, () => goThroughHistory(sessionKey, input)),
    },
    browser_tabs: {
      description:
        "List the open tabs. With `show` go to one and read it, with `close` close one",
      inputSchema: zodSchema(tabsInput),
      execute: (input: TabsInput, options) =>
        look(options, () => switchTabs(sessionKey, input)),
    },
    browser_click: {
      description:
        "Press a button or another element on the open page that isn't a plain link. May need the user's approval",
      inputSchema: zodSchema(clickInput),
      execute: (input: typeof clickInput._type, options) =>
        ask("browser_click", options, () => describeClick(sessionKey, input)),
    },
    browser_fill: {
      description:
        "Fill in fields on the open page, and press the button that sends them with `submitRef`. Do a whole form in one call. May need the user's approval. For a password, card or code, leave `value` out: the user types it on a private card, or their saved login is used. For a new account, `makePassword` makes and saves one. Give `submitRef` along with a password, or it can't be saved",
      inputSchema: zodSchema(fillInput),
      execute: async (input: typeof fillInput._type, options) => {
        const described = await orFailure(() =>
          describeFill(sessionKey, input, (code) => book.getSenders(code)),
        );
        if ("error" in described) {
          recordEffect(options.toolCallId, "read");
          return described;
        }
        const canRun = (await resolveSecrets(instanceId, described)) !== null;
        return ask(
          "browser_fill",
          options,
          () => Promise.resolve(described),
          canRun ? gated.browser_fill : browser_ask,
        );
      },
    },
    browser_upload: {
      description:
        "Put a stored file into a file field of the open page. May need the user's approval",
      inputSchema: zodSchema(uploadInput),
      execute: (input: UploadInput, options) =>
        ask("browser_upload", options, () => describeUpload(sessionKey, input)),
    },
    ...createScreenTools({ context, sessionKey, shelf, look, ask }),
    browser_hand_over: {
      description:
        "Ask the user to do something on the open page themselves, such as a captcha or a two-step code. They see the page live and take over. Then end your reply with one sentence that says what to do",
      inputSchema: zodSchema(handOverInput),
      execute: ({ reason }: HandOverInput, options) =>
        look(options, async () => {
          await handOver(sessionKey, reason);
          return {
            handedOver: true,
            session: getScope(sessionKey),
            reason,
            message:
              source === "web"
                ? "The card in the conversation shows the page with a button to take over. Say in one sentence what to do there. Don't touch that page until they say they are done."
                : `They can do it in the app: ${env.NEXT_PUBLIC_APP_URL}/dashboard. Say in one sentence what to do and give them this link. Don't touch that page until they say they are done.`,
          };
        }),
    },
  };
}
