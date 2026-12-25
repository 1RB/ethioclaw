import type { StepResult, ToolSet } from "ai";
import { parseManageConnectionsResult } from "~/app/(authenticated)/dashboard/_components/tool-results/connections/schema";
import { db } from "~/server/clients/db";
import {
  isTelegramConfigured,
  sendChatAction,
  sendTelegramMessage,
} from "~/server/clients/telegram";
import { toPlainRecordSafe } from "../context/build-context";

/** Telegram shows "typing" for 5s. */
const TYPING_MS = 4_500;

function getConnectLinks(step: StepResult<ToolSet>): string[] {
  return step.toolResults.flatMap(({ toolName, input, output }) => {
    if (!toolName.endsWith("MANAGE_CONNECTIONS")) return [];
    const parsed = parseManageConnectionsResult(
      output,
      toPlainRecordSafe(input),
    );
    return Object.entries(parsed?.results ?? {}).flatMap(([toolkit, entry]) =>
      entry.redirect_url?.startsWith("https://")
        ? [`Connect your ${toolkit}: ${entry.redirect_url}`]
        : [],
    );
  });
}

export interface TelegramTurn {
  /** Sends what can't wait for the reply: the next call waits for the user. */
  followStep: (step: StepResult<ToolSet> | undefined) => void;
  stop: () => void;
}

/** Shows in the linked chat that a reply is being written. Null without one. */
export async function startTelegramTurn(
  instanceId: string,
): Promise<TelegramTurn | null> {
  if (!isTelegramConfigured()) return null;
  try {
    const instance = await db.composioClawInstance.findUnique({
      where: { id: instanceId },
      select: { telegramChatId: true },
    });
    const chatId = instance?.telegramChatId;
    if (!chatId) return null;

    const report = (error: unknown) =>
      console.error("[telegram] sending failed:", error);
    const showTyping = () =>
      void sendChatAction(chatId, "typing").catch(report);
    showTyping();
    const timer = setInterval(showTyping, TYPING_MS);
    timer.unref();
    return {
      followStep: (step) => {
        const links = step ? getConnectLinks(step) : [];
        if (links.length === 0) return;
        void sendTelegramMessage(chatId, links.join("\n")).catch(report);
      },
      stop: () => clearInterval(timer),
    };
  } catch (error) {
    console.error("[telegram] following the reply failed:", error);
    return null;
  }
}
