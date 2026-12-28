import { zodSchema } from "ai";
import type { ToolSet } from "ai";
import type { z } from "zod";
import {
  browserCall,
  clickAtInput,
  clickInput,
  describedFill,
  dragInput,
  fillInput,
  keyInput,
  openInput,
  typeInput,
  uploadInput,
  type BrowserCall,
  type TypedSecret,
} from "~/server/browser/browser-call.schema";
import { BrowserError } from "~/server/browser/browser-error";
import { keepMadePassword } from "~/server/saved-logins/keep-made-password";
import { noteSignIn } from "~/server/saved-logins/note-sign-in";
import { resolveSecrets } from "~/server/saved-logins/resolve-secrets";
import type { AiBudget } from "../../../ai-limit/ai-budget";
import type { GateContext } from "../../approvals/gate-context";
import { gateTools, type GateToolsParams } from "../../approvals/gate-tools";
import { isCoveredCall } from "./is-covered-call";
import { orFailure } from "./or-failure";

interface GatedBrowserParams {
  context: GateContext;
  sessionKey: string;
  budget: AiBudget;
  run: (
    call: BrowserCall,
    secrets?: TypedSecret[],
  ) => Promise<Record<string, unknown>>;
}

/** What each takes from the model. It runs with the page's own words added. */
const INPUTS: Record<string, z.ZodTypeAny> = {
  browser_open: openInput,
  browser_click: clickInput,
  browser_click_at: clickAtInput,
  browser_drag: dragInput,
  browser_type: typeInput,
  browser_key: keyInput,
  browser_upload: uploadInput,
};

/** Everything in the browser that can change something, behind the approval gate. */
export function createGatedBrowser({
  context,
  sessionKey,
  budget,
  run,
}: GatedBrowserParams) {
  const { instanceId, guard } = context;

  const fill = async (input: unknown) => {
    const form = describedFill.parse(input);
    const secrets = await resolveSecrets(instanceId, form);
    if (secrets) await keepMadePassword(instanceId, form, secrets);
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
  };

  const tools: ToolSet = {
    browser_fill: {
      inputSchema: zodSchema(fillInput),
      execute: (input: unknown) => orFailure(() => fill(input)),
    },
  };
  for (const [toolName, schema] of Object.entries(INPUTS)) {
    tools[toolName] = {
      inputSchema: zodSchema(schema),
      execute: (input: unknown) =>
        orFailure(async () => {
          const call = browserCall.safeParse({ toolName, input });
          if (!call.success) throw new BrowserError("Look at the page again.");
          return run(call.data);
        }),
    };
  }

  const gated: GateToolsParams = {
    composioSessionId: sessionKey,
    context,
    tools,
    isCovered: (toolName, input) =>
      isCoveredCall(toolName, input, { sessionKey, guard, budget }),
  };
  // For what only the user can type. Auto mode can't answer for them.
  const { browser_fill: browser_ask } = gateTools({
    ...gated,
    isCovered: undefined,
    context: { ...context, guard: guard === "none" ? "ask" : guard },
  });
  return { gated: gateTools(gated), browser_ask };
}
