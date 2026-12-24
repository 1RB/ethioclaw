import type {
  MessageGuard,
  MessageRole,
  MessageSource,
  MessageType,
  Prisma,
} from "~/generated/prisma/client";
import type { Tx } from "./with-instance-lock";

export interface NewMessage {
  /** Fixed for anything that can arrive twice, such as `tg-<chat>-<message>`. */
  id: string;
  instanceId: string;
  role: MessageRole;
  messageType: MessageType;
  source: MessageSource;
  content: Prisma.InputJsonValue;
  /** Missing starts a new turn with the message's own id. */
  turnId?: string;
  guard?: MessageGuard;
  needsReply: boolean;
  contextNote?: string;
  quotedMessageId?: string;
  quotedBubbleKey?: string;
  quotedApprovalId?: string;
  quotedText?: string;
}

export interface AddedMessage {
  id: string;
  turnId: string;
  createdAt: Date;
  /** False if this id was stored already. Nothing was changed then. */
  isNew: boolean;
}

/**
 * Adds a row under the instance lock. `createdAt` is the later of now and 1ms
 * after the newest row, so the order of messages is total. Throws CONFLICT if
 * the id belongs to another instance.
 */
export function addMessage(_tx: Tx, _message: NewMessage): Promise<AddedMessage> {
  throw new Error("addMessage is not built yet");
}
