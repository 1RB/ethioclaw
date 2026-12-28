import { z } from "zod";
import { connectToolkit } from "~/lib/connect-app";
import { toolEffect } from "../trustclaw/agent/tool-effect.schema";

export const USER_REACTIONS = ["❤️", "👍", "👎", "😂", "‼️", "❓"] as const;

export const reactionEmoji = z.enum(USER_REACTIONS);
export type ReactionEmoji = z.infer<typeof reactionEmoji>;

/** How long after sending an older message can still be edited. */
export const EDIT_WINDOW_MS = 15 * 60 * 1000;

/**
 * Names one bubble of a message: "<segment>.<bubble>", both from 0, as given by
 * `splitBubbles`. User messages and cards have a single target, "". A card is
 * told apart by its approval id.
 */
export const bubbleKey = z.string().regex(/^(\d{1,3}\.[0-2])?$/);

const textPart = z.object({
  type: z.literal("text"),
  text: z.string(),
  /** Show this text only while one of these approvals is undecided. */
  whilePending: z.array(z.string()).optional(),
});

/** The bytes stay on the server. `url` is the image route, or local while sending. */
const imagePart = z.object({
  type: z.literal("image"),
  url: z.string(),
  /** Null for images stored before sizes were recorded. */
  width: z.number().nullable(),
  height: z.number().nullable(),
});

/** Get it at `url`, which opens pictures, PDFs, sound and video in place. */
export const threadFilePart = z.object({
  type: z.literal("file"),
  fileId: z.string(),
  name: z.string(),
  mediaType: z.string(),
  size: z.number(),
  url: z.string(),
  /** Of pictures, and null if they aren't known. */
  width: z.number().nullable(),
  height: z.number().nullable(),
  /** A voice message they recorded. */
  isVoice: z.boolean(),
});
export type ThreadFilePart = z.infer<typeof threadFilePart>;

/** Only older messages have these. The recording itself isn't sent. */
const audioPart = z.object({ type: z.literal("audio") });

/** A card to connect an app, written by the app itself. It is never a tool call. */
const connectCardPart = z.object({
  type: z.literal("connect_card"),
  toolkit: connectToolkit,
});

export const threadToolPart = z.object({
  type: z.literal("dynamic-tool"),
  toolCallId: z.string(),
  toolName: z.string(),
  /** A stored call that never reported back stays "input-available". */
  state: z.enum([
    "input-streaming",
    "input-available",
    "output-available",
    "output-error",
  ]),
  input: z.record(z.unknown()),
  output: z.record(z.unknown()).nullable(),
  /** Missing on older rows, which means "change". */
  effect: toolEffect.optional(),
  /** The output of a read was left out. `conversation.steps` has it. */
  isTrimmed: z.boolean(),
});
export type ThreadToolPart = z.infer<typeof threadToolPart>;

export const threadPart = z.discriminatedUnion("type", [
  textPart,
  imagePart,
  audioPart,
  threadFilePart,
  threadToolPart,
  connectCardPart,
]);
export type ThreadPart = z.infer<typeof threadPart>;

const threadReaction = z.discriminatedUnion("actor", [
  z.object({
    actor: z.literal("user"),
    bubbleKey,
    emoji: reactionEmoji,
  }),
  z.object({
    actor: z.literal("assistant"),
    bubbleKey,
    /** Any one emoji. */
    emoji: z.string(),
  }),
]);
export type ThreadReaction = z.infer<typeof threadReaction>;

const threadQuote = z.object({
  id: z.string(),
  bubbleKey,
  /** The quoted card. `cards` has its current state. */
  approvalId: z.string().nullable(),
  role: z.enum(["user", "assistant"]),
  /** For a card, its title. */
  excerpt: z.string(),
  deleted: z.boolean(),
});
export type ThreadQuote = z.infer<typeof threadQuote>;

const recordEntry = z.object({
  /** Ready to show, such as "Email sent to sara@example.com". */
  text: z.string(),
  /** The call in this message's parts. For a crew member's, the delegate call. */
  toolCallId: z.string(),
  /** Set if it was held first. Its card says the same, so it gets no receipt. */
  approvalId: z.string().nullable(),
});

/**
 * What one reply changed, in words, from stored results and never from the
 * model. Includes requests of this reply that were approved later.
 */
export const replyRecord = z.object({
  done: z.array(recordEntry),
  /** With the reason: "Didn't send: ...". */
  failed: z.array(recordEntry),
  /** Cut off, so they may or may not have gone through. */
  uncertain: z.array(recordEntry),
  /** Calls that were not made because a newer message arrived. */
  skipped: z.number(),
});
export type ReplyRecord = z.infer<typeof replyRecord>;

export const threadMessage = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  source: z.enum(["web", "telegram", "cron"]),
  parts: z.array(threadPart),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  runStatus: z.enum(["running", "complete", "stopped", "failed", "superseded"]),
  turnId: z.string().nullable(),
  answeredById: z.string().nullable(),
  /** User messages: no run has taken it yet. */
  waiting: z.boolean(),
  /** User messages: stopped before it was answered. Offer `conversation.answer`. */
  unanswered: z.boolean(),
  edited: z.boolean(),
  /** "recent" ends EDIT_WINDOW_MS after `createdAt`. */
  editable: z.enum(["always", "recent", "never"]),
  retry: z.enum(["rerun", "continue"]).nullable(),
  removal: z.enum(["unsend", "delete"]).nullable(),
  unsent: z.object({ alreadyDone: z.array(z.string()) }).nullable(),
  quote: threadQuote.nullable(),
  reactions: z.array(threadReaction),
  /** The full request behind a short label. */
  note: z.string().nullable(),
  /**
   * On every reply, however it ended, and so far on one that is running. Empty
   * means nothing was changed. Null on user messages, whose record is that of the
   * replies with the same `turnId`, and where it isn't known: replies from before
   * effects were recorded.
   */
  record: replyRecord.nullable(),
});
export type ThreadMessage = z.infer<typeof threadMessage>;
