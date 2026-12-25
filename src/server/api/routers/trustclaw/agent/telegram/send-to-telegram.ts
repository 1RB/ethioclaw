import { sendTelegramMessage } from "~/server/clients/telegram";
import { withoutRemoteMedia } from "~/server/clients/without-remote-media";

const MAX_CHARS = 32_768;

/** Sends a reply in as many messages as it needs, cut between paragraphs. */
export async function sendToTelegram(
  chatId: string,
  text: string,
): Promise<void> {
  // Before cutting, since it can make the text longer than a message may be.
  let rest = withoutRemoteMedia(text).trim();
  while (rest) {
    const end =
      rest.length <= MAX_CHARS
        ? rest.length
        : Math.max(rest.lastIndexOf("\n\n", MAX_CHARS), MAX_CHARS / 2);
    await sendTelegramMessage(chatId, rest.slice(0, end));
    rest = rest.slice(end).trim();
  }
}
