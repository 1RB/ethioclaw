import { getConnectReply, type ConnectToolkit } from "~/lib/connect-app";
import { addMessage, type AddedMessage } from "./add-message";
import type { LockedInstance, Tx } from "./with-instance-lock";

/**
 * Answers a message at once with a card to connect an app. No model runs and no
 * network is needed, so this holds when nothing else can be reached.
 */
export async function storeConnectCard(
  tx: Tx,
  instance: LockedInstance,
  { id: messageId, turnId }: AddedMessage,
  toolkit: ConnectToolkit,
): Promise<void> {
  const { id: answeredById } = await addMessage(tx, {
    id: `connect-${messageId}`,
    instanceId: instance.id,
    role: "assistant",
    messageType: "regular",
    source: "web",
    content: [
      { type: "text", text: getConnectReply(instance.approvalMode) },
      { type: "connect_card", toolkit },
    ],
    turnId,
    replyToId: messageId,
    needsReply: false,
  });
  await tx.message.update({
    where: { id: messageId },
    data: { answeredById },
  });
}
