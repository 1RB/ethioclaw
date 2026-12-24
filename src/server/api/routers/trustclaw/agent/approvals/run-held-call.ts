import { z } from "zod";
import { createComposioClient } from "~/server/clients/composio";
import { deepSanitize, toPlainRecordSafe } from "../context/build-context";
import { describeApp } from "./describe-app";

interface HeldCall {
  toolName: string;
  input: Record<string, unknown>;
  slugs: string[];
  composioSessionId: string;
}

/** The app answered and refused, so nothing was done. */
const refusal = z.object({ status: z.number().int().min(400).max(499) });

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
}: HeldCall): Promise<HeldCallRun> {
  let hasStarted = false;
  try {
    const session = await createComposioClient().use(composioSessionId);
    const tools = await session.tools();
    const execute = tools[toolName]?.execute;
    if (!execute) {
      return {
        output: { successful: false, error: "That tool is no longer available" },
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
    if (hasStarted && !refusal.safeParse(error).success) {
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
