import { z } from "zod";

const telegramUser = z.object({
  id: z.number().int(),
  is_bot: z.boolean(),
  first_name: z.string(),
  last_name: z.string().optional(),
  username: z.string().optional(),
  language_code: z.string().optional(),
  is_premium: z.boolean().optional(),
});

const telegramChat = z.object({
  id: z.number().int(),
  type: z.enum(["private", "group", "supergroup", "channel"]),
  title: z.string().optional(),
  username: z.string().optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
});

const telegramFile = z.object({
  file_id: z.string(),
  file_size: z.number().optional(),
  mime_type: z.string().optional(),
  file_name: z.string().optional(),
});
export type TelegramFile = z.infer<typeof telegramFile>;

const telegramMessage = z.object({
  message_id: z.number().int(),
  from: telegramUser.optional(),
  date: z.number().int(),
  chat: telegramChat,
  text: z.string().optional(),
  /** What stands below a photo or file. */
  caption: z.string().optional(),
  /** The same picture in several sizes, the largest last. */
  photo: z.array(telegramFile).optional(),
  document: telegramFile.optional(),
  voice: telegramFile.optional(),
  audio: telegramFile.extend({ title: z.string().optional() }).optional(),
  video: telegramFile.optional(),
  video_note: telegramFile.optional(),
  sticker: telegramFile
    .extend({
      is_animated: z.boolean(),
      is_video: z.boolean(),
      emoji: z.string().optional(),
    })
    .optional(),
  /** Photos sent together arrive as a message each. */
  media_group_id: z.string().optional(),
  /** There if someone else wrote it and it was only passed on. */
  forward_origin: z.object({ type: z.string() }).optional(),
  /** When it was last edited, in seconds. */
  edit_date: z.number().int().optional(),
});
export type TelegramMessage = z.infer<typeof telegramMessage>;

export const telegramUpdateInput = z.object({
  update_id: z.number().int(),
  message: telegramMessage.optional(),
  edited_message: telegramMessage.optional(),
});

export type TelegramUpdate = z.infer<typeof telegramUpdateInput>;
