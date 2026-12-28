import {
  browserCall,
  type TypedSecret,
} from "~/server/browser/browser-call.schema";
import { runApprovedBrowserCall } from "~/server/browser/run-browser-call";
import { createComposioClient } from "~/server/clients/composio";
import { isRefusal } from "../is-refusal";
import { deepSanitize, toPlainRecordSafe } from "../context/build-context";
import { describeApp } from "./describe-app";

interface HeldCall {
  toolName: string;
  input: Record<string, unknown>;
  slugs: string[];
  composioSessionId: string;
  /** The reply that asked for it. */
  messageId: string | null;
  /** For the browser. They are in no stored input. */
  secrets?: TypedSecret[];
}

export interface HeldCallRun {
  output: Record<string, unknown>;
  /** The call went out but no answer came, so it may have gone through. */
  isUncertain: boolean;
}

/** Runs an approved call exactly as stored. A failure is part of the output. */
export async function runHeldCall({
  toolName,
  input,
  slugs,
  composioSessionId,
  messageId,
  secrets,
}: HeldCall): Promise<HeldCallRun> {
  const forBrowser = browserCall.safeParse({ toolName, input });
  if (forBrowser.success) {
    const { output, isUncertain } = await runApprovedBrowserCall(
      composioSessionId,
      forBrowser.data,
      { secrets, messageId },
    );
    return { output: toPlainRecordSafe(deepSanitize(output)), isUncertain };
  }
  let hasStarted = false;
  try {
    const composio = createComposioClient();
    const session = await composio.use(composioSessionId);
    const tools = await session.tools();
    // By default it repeats a request whose answer got lost, and sends twice.
    composio.getClient().maxRetries = 0;
    const execute = tools[toolName]?.execute;
    if (!execute) {
      return {
        output: {
          successful: false,
          error: "That tool is no longer available",
        },
        isUncertain: false,
      };
    }
    hasStarted = true;
    const output: unknown = await execute(input, {
      toolCallId: crypto.randomUUID(),
      messages: [],
    });
    return {
      output: toPlainRecordSafe(deepSanitize(output)),
      isUncertain: false,
    };
  } catch (error) {
    // Without an answer nobody knows, and saying it failed would invite a repeat.
    if (hasStarted && !isRefusal(error)) {
      return {
        output: {
          successful: false,
          error: `The connection broke off, so it may have gone through. Check ${describeApp(slugs).name} before trying again.`,
        },
        isUncertain: true,
      };
    }
    return {
      output: {
        successful: false,
        error: error instanceof Error ? error.message : "The action failed",
      },
      isUncertain: false,
    };
  }
}
