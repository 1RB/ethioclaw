import { z } from "zod";
import { connectToolkit } from "~/lib/connect-app";
import { toolEffect } from "./tool-effect.schema";

export const storedTextPart = z.object({
  type: z.literal("text"),
  text: z.string(),
  /** Show this text only while one of these approvals is undecided. */
  whilePending: z.array(z.string()).optional(),
  /** The app wrote this because the day's limit was reached. No model said it. */
  isLimitNotice: z.literal(true).optional(),
  /** The app wrote this because the provider's safety check ended the reply. */
  isDeclined: z.literal(true).optional(),
});
export type StoredTextPart = z.infer<typeof storedTextPart>;

export const storedImagePart = z.object({
  type: z.literal("image"),
  /** A data URL. */
  image: z.string(),
  /** Missing on images from before sizes were recorded. */
  width: z.number().optional(),
  height: z.number().optional(),
});

/** Only older messages have these. */
export const storedAudioPart = z.object({
  type: z.literal("audio"),
  audio: z.string(),
});

export const storedToolPart = z.object({
  type: z.literal("dynamic-tool"),
  toolCallId: z.string(),
  toolName: z.string(),
  /** "input-available" is a call that never reported back. */
  state: z.enum(["input-available", "output-available"]),
  input: z.record(z.unknown()).catch({}),
  output: z.record(z.unknown()).catch({}),
  /** Missing on older rows, which counts as "change". */
  effect: toolEffect.optional(),
});
export type StoredToolPart = z.infer<typeof storedToolPart>;

/**
 * A card to connect an app, stored by the app itself. It isn't a tool call and
 * must never be shown to the model as one.
 */
export const storedConnectCardPart = z.object({
  type: z.literal("connect_card"),
  toolkit: connectToolkit,
});

export const storedUserPart = z.discriminatedUnion("type", [
  storedTextPart,
  storedImagePart,
  storedAudioPart,
]);
/** User content as it is stored. Audio reaches the model only as a note. */
export type StoredUserPart = z.infer<typeof storedUserPart>;

export const storedPart = z.discriminatedUnion("type", [
  storedTextPart,
  storedImagePart,
  storedAudioPart,
  storedToolPart,
  storedConnectCardPart,
]);
export type StoredPart = z.infer<typeof storedPart>;

/**
 * Reads `Message.content`. Parts it doesn't know are left out, so parsing a
 * stored row never fails.
 */
export const storedContent = z
  .array(z.unknown())
  .catch([])
  .transform((parts) =>
    parts.flatMap((part) => {
      const parsed = storedPart.safeParse(part);
      return parsed.success ? [parsed.data] : [];
    }),
  );
