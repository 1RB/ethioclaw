import type { TelegramFile, TelegramMessage } from "./_telegram-webhook.schema";

export interface TelegramMedia {
  telegramFileId: string;
  name: string;
  mediaType?: string;
  /** Missing if Telegram doesn't say. */
  size?: number;
  /** They recorded it for this chat. */
  isVoice: boolean;
}

/** The photo or file that came with a message. */
export function getTelegramMedia(
  message: TelegramMessage,
): TelegramMedia | null {
  const { photo, document, voice, audio, video, video_note, sticker } = message;
  const toMedia = (
    file: TelegramFile,
    name: string,
    mediaType?: string,
  ): TelegramMedia => ({
    telegramFileId: file.file_id,
    name: file.file_name ?? name,
    mediaType: file.mime_type ?? mediaType,
    size: file.file_size,
    isVoice: file === voice || file === video_note,
  });

  const largest = photo?.at(-1);
  if (largest) return toMedia(largest, "Photo.jpg", "image/jpeg");
  if (voice) return toMedia(voice, "Voice message.ogg", "audio/ogg");
  if (video) return toMedia(video, "Video.mp4", "video/mp4");
  if (video_note) return toMedia(video_note, "Video message.mp4", "video/mp4");
  if (audio) return toMedia(audio, audio.title ?? "Recording", "audio/mpeg");
  // A moving sticker can't be looked at, so its emoji has to do.
  if (sticker && !sticker.is_animated && !sticker.is_video) {
    return toMedia(sticker, "Sticker.webp", "image/webp");
  }
  return document ? toMedia(document, "File") : null;
}
