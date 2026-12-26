import { zodSchema } from "ai";
import type { ToolExecutionOptions, ToolSet } from "ai";
import {
  describeClick,
  describeFill,
  findLink,
  lookAtPage,
} from "~/server/browser/browser-actions";
import {
  clickInput,
  describedClick,
  describedFill,
  fillInput,
  followInput,
  lookInput,
  openInput,
  type BrowserCall,
  type TypedSecret,
} from "~/server/browser/browser-call.schema";
import { BrowserError } from "~/server/browser/browser-error";
import { runBrowserCall } from "~/server/browser/run-browser-call";
import { findSavedLogin } from "~/server/saved-logins/find-saved-login";
import { noteSignIn } from "~/server/saved-logins/note-sign-in";
import { resolveSecrets } from "~/server/saved-logins/resolve-secrets";
import type { GateContext } from "../approvals/gate-context";
import { gateTools, type GateToolsParams } from "../approvals/gate-tools";
import type { AddressBook } from "./address-book";
import { isFreeToOpen } from "./is-free-to-open";

async function orFailure<T>(
  work: () => Promise<T>,
): Promise<T | { successful: false; error: string }> {
  try {
    return await work();
  } catch (error) {
    if (!(error instanceof BrowserError)) {
      console.error("[browser] a call failed:", error);
    }
    return {
      successful: false,
      error:
        error instanceof BrowserError
          ? error.message
          : "The browser didn't answer.",
    };
  }
}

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
}

/**
 * The browser on the worker. Looking at pages is free. Clicks and forms go
 * through the same gate as every app, described in the page's own words.
 */
export function createBrowserTools({
  context,
  sessionKey,
  book,
}: BrowserToolsParams): ToolSet {
  const { instanceId, guard, recordEffect } = context;
  const run = async (call: BrowserCall, secrets?: TypedSecret[]) => {
    const { output } = await runBrowserCall(sessionKey, call, secrets);
    return withSavedLogin(instanceId, output);
  };

  const gated: GateToolsParams = {
    composioSessionId: sessionKey,
    context,
    tools: {
      browser_open: {
        inputSchema: zodSchema(openInput),
        execute: (input: unknown) =>
          run({ toolName: "browser_open", input: openInput.parse(input) }),
      },
      browser_click: {
        inputSchema: zodSchema(clickInput),
        execute: (input: unknown) =>
          run({
            toolName: "browser_click",
            input: describedClick.parse(input),
          }),
      },
      browser_fill: {
        inputSchema: zodSchema(fillInput),
        execute: async (input: unknown) => {
          const form = describedFill.parse(input);
          const secrets = await resolveSecrets(instanceId, form);
          const output = await run(
            { toolName: "browser_fill", input: form },
            secrets ?? [],
          );
          return noteSignIn(instanceId, {
            form,
            typed: [],
            shouldRemember: false,
            output,
          });
        },
      },
    },
  };
  const { browser_open, browser_click, browser_fill } = gateTools(gated);
  // For what only the user can type. Auto mode can't answer for them.
  const { browser_fill: browser_ask } = gateTools({
    ...gated,
    context: { ...context, guard: guard === "none" ? "ask" : guard },
  });

  const open = async (
    url: string,
    options: ToolExecutionOptions,
    text?: string,
  ): Promise<unknown> => {
    const isFree = await isFreeToOpen(url, {
      instanceId,
      sessionKey,
      guard,
      book,
      text,
    });
    if (!isFree) {
      const thought = `${text ? `Follow the ${text} to` : "Open"} ${new URL(url).host}`;
      return browser_open?.execute?.({ url, thought }, options);
    }
    recordEffect(options.toolCallId, "read");
    return run({ toolName: "browser_open", input: { url } });
  };

  return {
    browser_open: {
      description:
        "Open a web page and read it. Returns an outline whose elements have refs such as e12",
      inputSchema: zodSchema(openInput),
      execute: ({ url }: { url: string }, options) => open(url, options),
    },
    browser_look: {
      description:
        "Read the open page again, or the next part of a long one with `from`",
      inputSchema: zodSchema(lookInput),
      execute: ({ from }: { from?: number }, { toolCallId }) => {
        recordEffect(toolCallId, "read");
        return orFailure(async () =>
          withSavedLogin(instanceId, await lookAtPage(sessionKey, from)),
        );
      },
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
    browser_click: {
      description:
        "Press a button or another element on the open page that isn't a plain link. May need the user's approval",
      inputSchema: zodSchema(clickInput),
      execute: async (input: typeof clickInput._type, options) => {
        const described = await orFailure(() =>
          describeClick(sessionKey, input),
        );
        if ("error" in described) {
          recordEffect(options.toolCallId, "read");
          return described;
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the gate's untyped result
        return browser_click?.execute?.(described, options);
      },
    },
    browser_fill: {
      description:
        "Fill in fields on the open page, and press the button that sends them with `submitRef`. Do a whole form in one call. May need the user's approval. For a password, card or code, leave `value` out: the user types it on a private card, or their saved login is used. Give `submitRef` along with a password, or it can't be saved",
      inputSchema: zodSchema(fillInput),
      execute: async (input: typeof fillInput._type, options) => {
        const described = await orFailure(() =>
          describeFill(sessionKey, input),
        );
        if ("error" in described) {
          recordEffect(options.toolCallId, "read");
          return described;
        }
        const canRun = (await resolveSecrets(instanceId, described)) !== null;
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the gate's untyped result
        return (canRun ? browser_fill : browser_ask)?.execute?.(
          described,
          options,
        );
      },
    },
  };
}
