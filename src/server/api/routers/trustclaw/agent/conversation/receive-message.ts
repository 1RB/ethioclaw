import type { Prisma } from "~/generated/prisma/client";
import { getLiveRunId } from "../../../conversation/get-live-run-id";
import type {
  OutgoingImage,
  SendAction,
  MessageQuote,
} from "../../../conversation/send-message.schema";
import type { StoredUserPart } from "../stored-content.schema";
import { addMessage } from "./add-message";
import { claimConversation } from "./claim-conversation";
import { isStopWord } from "./is-stop-word";
import { resolveAction } from "./resolve-action";
import { resolveQuote } from "./resolve-quote";
import { stopByWord } from "./stop-by-word";
import { storeConnectCard } from "./store-connect-card";
import type { LockedInstance, Tx } from "./with-instance-lock";

interface ReceivedMessage {
  id: string;
  text: string;
  source: "web" | "telegram";
  images?: OutgoingImage[];
  quote?: MessageQuote;
  action?: SendAction;
  /** Written by the server, about a message that corrects an earlier one. */
  correctionNote?: string;
}

export type ReceiveResult =
  | { status: "stored"; isClaimed: boolean }
  | { status: "already_started" }
  | { status: "not_found" };

function toContent({ text, images = [] }: ReceivedMessage) {
  const parts: StoredUserPart[] = [
    ...(text.trim() ? [{ type: "text" as const, text: text.trim() }] : []),
    ...images.map(({ data, width, height }) => ({
      type: "image" as const,
      image: data,
      width,
      height,
    })),
  ];
  return parts satisfies Prisma.InputJsonValue;
}

/**
 * Stores what the user sent and makes `runId` answer it, unless a run is alive
 * that will. The same id is stored once, so sending it again is safe.
 */
export async function receiveMessage(
  tx: Tx,
  instance: LockedInstance,
  message: ReceivedMessage,
  runId: string,
): Promise<ReceiveResult> {
  const { id, text, source, images = [], quote, action } = message;
  const instanceId = instance.id;

  // `addMessage` does the rest, such as refusing an id that isn't theirs.
  const isStored = (await tx.message.count({ where: { id } })) > 0;
  const quoted =
    quote && !isStored ? await resolveQuote(tx, instanceId, quote) : {};
  if (!quoted) return { status: "not_found" };

  const resolved =
    action && action.type !== "needs_app" && !isStored
      ? await resolveAction(tx, instanceId, action)
      : null;
  if (resolved && resolved.status !== "ok") return resolved;

  const isStop =
    !isStored &&
    !action &&
    images.length === 0 &&
    getLiveRunId(instance) !== null &&
    isStopWord(text);
  if (isStop) await stopByWord(tx, instance);

  const contextNote = resolved?.contextNote ?? message.correctionNote;
  const needsApp = action?.type === "needs_app" ? action.toolkit : null;
  const added = await addMessage(tx, {
    id,
    instanceId,
    role: "user",
    messageType: "regular",
    source,
    content: toContent(message),
    needsReply: !isStop && !needsApp,
    guard: message.correctionNote ? "ask" : (resolved?.guard ?? "none"),
    ...quoted,
    ...(contextNote && { contextNote }),
  });
  if (needsApp && added.isNew) {
    await storeConnectCard(tx, instance, added, needsApp);
  }
  return {
    status: "stored",
    isClaimed: await claimConversation(tx, instance, runId),
  };
}
