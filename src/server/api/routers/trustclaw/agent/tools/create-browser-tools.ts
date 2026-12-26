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
} from "~/server/browser/browser-call.schema";
import { BrowserError } from "~/server/browser/browser-error";
import { runBrowserCall } from "~/server/browser/run-browser-call";
import type { GateContext } from "../approvals/gate-context";
import { gateTools } from "../approvals/gate-tools";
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

interface BrowserToolsParams {
  context: GateContext;
  /** Stored with an approval, so that it runs where its page is open. */
  sessionKey: string;
  /** Addresses that apps returned. */
  found: Set<string>;
}

/**
 * The browser on the worker. Looking at pages is free. Clicks and forms go
 * through the same gate as every app, described in the page's own words.
 */
export function createBrowserTools({
  context,
  sessionKey,
  found,
}: BrowserToolsParams): ToolSet {
  const { instanceId, guard, recordEffect } = context;
  const run = async (call: BrowserCall) =>
    (await runBrowserCall(sessionKey, call)).output;

  const { browser_open, browser_click, browser_fill } = gateTools({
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
        execute: (input: unknown) =>
          run({ toolName: "browser_fill", input: describedFill.parse(input) }),
      },
    },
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
      found,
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
        return orFailure(() => lookAtPage(sessionKey, from));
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
        "Fill in fields on the open page, and press the button that sends them with `submitRef`. Do a whole form in one call. May need the user's approval. Never for passwords, cards or codes",
      inputSchema: zodSchema(fillInput),
      execute: async (input: typeof fillInput._type, options) => {
        const described = await orFailure(() =>
          describeFill(sessionKey, input),
        );
        if ("error" in described) {
          recordEffect(options.toolCallId, "read");
          return described;
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the gate's untyped result
        return browser_fill?.execute?.(described, options);
      },
    },
  };
}
