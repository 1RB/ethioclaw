import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import type { ApprovalState } from "~/server/api/routers/assistant/approval-state.schema";
import type { CardState } from "~/server/api/routers/conversation/card-state";
import type { EditOutput } from "~/server/api/routers/conversation/edit.schema";
import type {
  MessageQuote,
  OutgoingImage,
  SendAction,
} from "~/server/api/routers/conversation/send-message.schema";
import type {
  ReactionEmoji,
  ThreadMessage,
} from "~/server/api/routers/conversation/thread-message";
import type { UnsendOutput } from "~/server/api/routers/conversation/unsend.schema";

/** Every localStorage key of the conversation starts with this. */
export const LOCAL_KEY_PREFIX = "ethioclaw:conversation:";

export interface OutgoingMessage {
  /**
   * A UUID, for a message that was written before there was a conversation.
   * Sending the same id again stores nothing new.
   */
  id?: string;
  text: string;
  images?: OutgoingImage[];
  quote?: MessageQuote;
  action?: SendAction;
}

/** One bubble. The key is "" for user messages, cards and whole messages. */
export interface BubbleTarget {
  messageId: string;
  bubbleKey: string;
  /** Set for a card. A reply can show several, all with the key "". */
  approvalId?: string;
}

export type Delivery =
  | "sending"
  | "sent"
  | "offline"
  | "failed"
  /** Written too long ago to go out by itself. */
  | "held_back";

/** A change to the user's own reaction that the server hasn't confirmed. */
export interface ReactionDelivery {
  state: "sending" | "failed";
  /** What it should become. Null takes the reaction back. */
  emoji: ReactionEmoji | null;
}

export interface ThreadItem extends ThreadMessage {
  /** Set on the user's own messages until a reply starts. */
  delivery: Delivery | null;
  /** The reply is being streamed into this browser. */
  isLive: boolean;
  /**
   * By bubble key. `reactions` holds what the server has, so an entry here goes
   * first. "sending" shows its emoji as if it were saved. "failed" shows it
   * muted, or the saved one if it was to be taken back, and a tap tries again.
   */
  reactionDelivery: Record<string, ReactionDelivery>;
}

export interface LiveRun {
  runId: string;
  /** Null while it is still getting ready. */
  replyId: string | null;
  /** The live step, such as "Checking Gmail". */
  label: string | null;
  /** Epoch milliseconds. */
  startedAt: number;
}

export interface ConversationState {
  instanceId: string;
  /** Server rows, the live reply and unsent messages, in the order shown. */
  messages: ThreadItem[];
  run: LiveRun | null;
  /** Stop was pressed, and the server hasn't said yet how it ended. */
  stopping: { replyId: string | null } | null;
  /** Every undecided approval, whether or not its message is loaded. */
  pending: CardState[];
  /** The current state of every approval seen so far, by id. */
  cards: Record<string, CardState>;
  /** To-dos that can still be tapped. `send` takes one out at once. */
  openSuggestionIds: string[];
  lastReadAt: Date | null;
  isOnline: boolean;
  isLoading: boolean;
  error: Error | null;
  hasOlder: boolean;
  isLoadingOlder: boolean;
  /** Until the connection is back, or `loadOlder` is called again. */
  hasOlderFailed: boolean;
}

export interface ConversationActions {
  /** Never refuses and never waits. Returns the id of the message. */
  send: (message: OutgoingMessage) => string;
  resend: (id: string) => void;
  discard: (id: string) => void;
  /** Tell the server that the user is typing. Call it on every change. */
  composing: () => void;
  stop: () => Promise<void>;
  edit: (id: string, text: string) => Promise<EditOutput>;
  unsend: (id: string) => Promise<UnsendOutput>;
  /** Undoes `unsend`. False once the text is gone. */
  restore: (id: string) => Promise<boolean>;
  /**
   * Sets the reaction, null takes it back. It never toggles: passing the `emoji`
   * of a failed `reactionDelivery` again tries again.
   */
  react: (target: BubbleTarget, emoji: ReactionEmoji | null) => void;
  retry: (replyId: string) => Promise<void>;
  /** For a message with `unanswered`. */
  answer: (id: string) => Promise<void>;
  /** `willGoOn` if a reply is sure to follow, which keeps its place free. */
  kick: (options?: { willGoOn?: boolean }) => void;
  /** Keeps a request as it is shown until `endDeciding`, whatever is heard meanwhile. */
  startDeciding: (approvalId: string) => void;
  /** Changes everything that depends on a request at once. Null leaves it open. */
  endDeciding: (approvalId: string, status: ApprovalState | null) => void;
  markRead: (messageId: string) => void;
  loadOlder: () => Promise<void>;
  /** Loads back to the message, scrolls to it and highlights the target. */
  jumpTo: (target: BubbleTarget) => Promise<void>;
}

export interface ComposerUi {
  mode:
    | { type: "new" }
    | { type: "edit"; messageId: string }
    /** `from` is where the menu held it, for the way to the field. */
    | { type: "reply"; target: BubbleTarget; from?: DOMRect };
  /** The menu measures the live element of its target. Never keep a rect here. */
  menu: {
    target: BubbleTarget;
    input: "touch" | "pointer" | "keyboard";
  } | null;
  sheet: {
    type: "steps" | "versions" | "text" | "full" | "request";
    target: BubbleTarget;
  } | null;
  /** The bubble that a 👎 asks about. */
  feedbackFor: BubbleTarget | null;
  /** They chose to paste an email instead of connecting one. */
  isPastingEmail: boolean;
  isSearchOpen: boolean;
  isVoiceOpen: boolean;
}

export interface ComposerState {
  /** Whether the + does anything. It keeps its place either way. */
  canAdd: boolean;
  mic: "off" | "on" | "hidden";
  /** Whether the microphone fits beside Send on a single line, too. */
  hasRoom: boolean;
  /** Whether Stop stands beside Send or Save, since words are in the field. */
  canStop: boolean;
  /** The one button at the end of the field. */
  end: "mic" | "send" | "save" | "stop";
  bar: "reply" | "edit" | null;
}

/** Unsaved changes to a request, by approval id, so a row can unmount freely. */
export interface CardDrafts {
  drafts: Record<string, ApprovalEdit[]>;
  setDraft: (approvalId: string, edits: ApprovalEdit[]) => void;
  clearDraft: (approvalId: string) => void;
}
