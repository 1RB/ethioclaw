import { zodSchema } from "ai";
import type { Tool } from "ai";
import { db } from "~/server/clients/db";
import { loadThreadMessages } from "../../../conversation/load-thread-messages";
import type { WireEvent } from "../../../conversation/wire";
import type { GateContext } from "../approvals/gate-context";
import { findMessageToReactTo } from "../conversation/find-message-to-react-to";
import { setAssistantReaction } from "../conversation/set-assistant-reaction";
import { withInstanceLock } from "../conversation/with-instance-lock";
import { mirrorReaction } from "../telegram/mirror-reaction";
import { reactSchema, type ReactInput } from "./react.schema";
import { toEmoji } from "./to-emoji";

interface ReactToolParams {
  context: Pick<GateContext, "instanceId" | "replyId" | "runId">;
  emit: (event: WireEvent) => void;
}

/** Leaves a reaction on a message of theirs. The turn goes on after it. */
export function createReactTool({
  context: { instanceId, replyId, runId },
  emit,
}: ReactToolParams): Tool<ReactInput, { reacted: boolean; message: string }> {
  return {
    description:
      "Put an emoji on a message of theirs, as people do in a chat, and go on. It replaces the one you left there before",
    inputSchema: zodSchema(reactSchema),
    execute: async ({ emoji: wanted, message: words }) => {
      const emoji = wanted === null ? null : toEmoji(wanted);
      if (wanted !== null && !emoji) {
        return {
          reacted: false,
          message: "Nothing was added: this has to be exactly one emoji.",
        };
      }
      const messageId = await withInstanceLock(instanceId, async (tx) => {
        const reply = await tx.message.findFirst({
          where: { id: replyId, instanceId, runId },
          select: { createdAt: true },
        });
        if (!reply) return null;
        const id = await findMessageToReactTo(tx, {
          instanceId,
          before: reply.createdAt,
          words,
        });
        if (id) await setAssistantReaction(tx, { instanceId, id, emoji });
        return id;
      });
      if (!messageId) {
        return {
          reacted: false,
          message:
            "Nothing was added: there is no message of theirs with these words. Leave `message` out for their newest one.",
        };
      }

      const [[message], isOnTelegram] = await Promise.all([
        loadThreadMessages(db, { instanceId, ids: [messageId] }).catch(
          () => [],
        ),
        mirrorReaction({ instanceId, messageId, emoji }),
      ]);
      if (message) emit({ type: "saved", message });
      return {
        reacted: true,
        message:
          isOnTelegram === false
            ? "It shows in the app, but Telegram doesn't have this emoji as a reaction."
            : "They see it. Don't mention it in words.",
      };
    },
  };
}
