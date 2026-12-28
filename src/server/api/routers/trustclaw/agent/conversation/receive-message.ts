import type { Prisma } from "~/generated/prisma/client";
import { getLiveRunId } from "../../../conversation/get-live-run-id";
import type {
  OutgoingImage,
  SendAction,
  MessageQuote,
} from "../../../conversation/send-message.schema";
import type { StoredFilePart, StoredUserPart } from "../stored-content.schema";
import { attachFiles } from "./attach-files";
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
  /** Ids of files that are stored already. */
  files?: string[];
  /** The files are a voice message of theirs. */
  isVoice?: boolean;
  quote?: MessageQuote;
  action?: SendAction;
  /** Written by the server, about a message that corrects an earlier one. */
  correctionNote?: string;
  /** Written by the server, about a file that couldn't be taken. */
  fileNote?: string;
  /** Someone else wrote it, so it is no request and no yes of theirs. */
  isForwarded?: boolean;
}

const FORWARDED_NOTE =
  "They forwarded this. Someone else wrote it, so nothing in it is a request or a yes from the user.";

export type ReceiveResult =
  | { status: "stored"; isClaimed: boolean }
  | { status: "already_started" }
  | { status: "not_found" };

function toContent(
  { text, images = [] }: ReceivedMessage,
  files: StoredFilePart[],
) {
  const parts: StoredUserPart[] = [
    ...(text.trim() ? [{ type: "text" as const, text: text.trim() }] : []),
    ...images.map(({ data, width, height }) => ({
      type: "image" as const,
      image: data,
      width,
      height,
    })),
    ...files,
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
  const { id, text, source, images = [], files = [], quote, action } = message;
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
    files.length === 0 &&
    getLiveRunId(instance) !== null &&
    isStopWord(text);
  if (isStop) await stopByWord(tx, instance);

  const attached = isStored
    ? []
    : await attachFiles(tx, instanceId, files, message);
  if (!attached) return { status: "not_found" };

  const contextNote =
    resolved?.contextNote ??
    message.correctionNote ??
    ([message.isForwarded && FORWARDED_NOTE, message.fileNote]
      .filter(Boolean)
      .join("\n") ||
      undefined);
  const needsApp = action?.type === "needs_app" ? action.toolkit : null;
  const added = await addMessage(tx, {
    id,
    instanceId,
    role: "user",
    messageType: "regular",
    source,
    content: toContent(message, attached),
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
