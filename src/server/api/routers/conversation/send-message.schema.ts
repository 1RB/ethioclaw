import { z } from "zod";
import { connectToolkit } from "~/lib/connect-app";
import { bubbleKey, threadMessage } from "./thread-message";

export const MAX_MESSAGE_CHARS = 50_000;
export const MAX_MESSAGE_IMAGES = 5;
/** How `/api/chat` refuses a message once the day's limit is reached. */
export const CHAT_CLOSED_STATUS = 423;
export const RELOAD_TO_SEND = "EthioClaw was updated. Reload to send this.";

/**
 * Something tapped rather than typed. The server writes the full request from
 * its own rows, so a client can't supply one.
 */
export const sendAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("suggestion"), id: z.string().min(1) }).strict(),
  z
    .object({ type: z.literal("panel_refresh"), id: z.string().min(1) })
    .strict(),
  z.object({ type: z.literal("brief") }).strict(),
  z.object({ type: z.literal("schedule") }).strict(),
  z
    .object({ type: z.literal("crew"), name: z.string().min(1).max(40) })
    .strict(),
  /** Answered with a stored card to connect the app. No model runs. */
  z.object({ type: z.literal("needs_app"), toolkit: connectToolkit }).strict(),
]);
export type SendAction = z.infer<typeof sendAction>;

export const outgoingImage = z
  .object({
    data: z
      .string()
      .regex(/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  })
  .strict();
export type OutgoingImage = z.infer<typeof outgoingImage>;

export const messageQuote = z
  .object({
    id: z.string().min(1),
    bubbleKey,
    /** The card, when replying to one. The server checks whose it is. */
    approvalId: z.string().min(1).optional(),
  })
  .strict()
  .refine(({ bubbleKey, approvalId }) => !approvalId || bubbleKey === "", {
    message: "A card has no bubble key",
  });
export type MessageQuote = z.infer<typeof messageQuote>;

export const outgoingMessage = z
  .object({
    /** Becomes the row's id, so a message sent twice is stored once. */
    id: z.string().uuid(),
    text: z.string().max(MAX_MESSAGE_CHARS),
    images: z.array(outgoingImage).max(MAX_MESSAGE_IMAGES).default([]),
    quote: messageQuote.optional(),
    action: sendAction.optional(),
  })
  .strict()
  .refine(({ text, images }) => text.trim() !== "" || images.length > 0, {
    message: "Empty message",
  });

/** The body of POST /api/chat. A kick only asks for waiting messages to be answered. */
export const chatRequest = z.union([
  z.object({ message: outgoingMessage }).strict(),
  z.object({ kick: z.literal(true) }).strict(),
]);
export type ChatRequest = z.input<typeof chatRequest>;

/** What clients from before this release send. They get a 409 with RELOAD_TO_SEND. */
export const outdatedChatRequest = z.object({
  messages: z.array(z.object({})),
});

/** The 202 answer, for when this request doesn't carry the run itself. */
export const chatAccepted = z.discriminatedUnion("status", [
  /** Null after a kick. */
  z.object({ status: z.literal("queued"), message: threadMessage.nullable() }),
  /** Another tap already ran this to-do. Nothing was added. */
  z.object({ status: z.literal("already_started") }),
]);
export type ChatAccepted = z.infer<typeof chatAccepted>;
