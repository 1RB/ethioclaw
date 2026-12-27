import { timingSafeEqual } from "crypto";
import { after, NextResponse } from "next/server";
import { env } from "~/env";
import { db } from "~/server/clients/db";
import { sendTelegramMessage } from "~/server/clients/telegram";
import { getTelegramMedia } from "./get-telegram-media";
import { storeTelegramEdit } from "./store-telegram-edit";
import { storeTelegramMessage } from "./store-telegram-message";
import { telegramUpdateInput } from "./_telegram-webhook.schema";

export const maxDuration = 300;

export async function POST(request: Request) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_WEBHOOK_SECRET) {
    return new Response("Telegram not configured", { status: 503 });
  }

  const secretToken =
    request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  const expectedSecret = env.TELEGRAM_WEBHOOK_SECRET;
  if (
    secretToken.length !== expectedSecret.length ||
    !timingSafeEqual(Buffer.from(secretToken), Buffer.from(expectedSecret))
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = telegramUpdateInput.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ ok: true });
  }

  const { message, edited_message: edited } = parsed.data;
  const received = message ?? edited;
  const media = message ? getTelegramMedia(message) : null;
  const text =
    received?.text ?? received?.caption ?? received?.sticker?.emoji ?? "";
  if (!received || (!text && !media) || received.chat.type !== "private") {
    return NextResponse.json({ ok: true });
  }
  const chatId = String(received.chat.id);

  if (message && text.startsWith("/start")) {
    await handleStartCommand(chatId, text);
    return NextResponse.json({ ok: true });
  }

  const instance = await db.composioClawInstance.findUnique({
    where: { telegramChatId: chatId },
    select: { id: true },
  });
  if (!instance) {
    after(
      sendTelegramMessage(
        chatId,
        `I don't recognize this chat. Link me from ${env.NEXT_PUBLIC_APP_URL}/dashboard/settings`,
      ).catch((error) =>
        console.error("[telegram-webhook] answering failed:", error),
      ),
    );
    return NextResponse.json({ ok: true });
  }

  try {
    // Stored before Telegram hears that it arrived. The id is fixed, so sending
    // the same update again adds nothing.
    const run = message
      ? await storeTelegramMessage(instance.id, { ...received, text, media })
      : await storeTelegramEdit(instance.id, { ...received, text, media });
    if (run) after(run);
  } catch (error) {
    console.error("[telegram-webhook] storing the message failed:", error);
    return NextResponse.json({ error: "Try again" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

async function handleStartCommand(chatId: string, text: string): Promise<void> {
  const parts = text.split(" ");
  const token = parts[1]?.trim();

  if (!token) {
    await sendTelegramMessage(
      chatId,
      `Welcome! To link your EthioClaw agent, use the link from ${env.NEXT_PUBLIC_APP_URL}/dashboard/settings.`,
    );
    return;
  }

  const { count } = await db.composioClawInstance.updateMany({
    where: {
      telegramLinkToken: token,
      telegramChatId: null,
      telegramLinkTokenExpiresAt: { gt: new Date() },
    },
    data: {
      telegramChatId: chatId,
      telegramLinkToken: null,
      telegramLinkTokenExpiresAt: null,
    },
  });

  if (count === 0) {
    await sendTelegramMessage(
      chatId,
      `Invalid or expired link token. Please generate a new one from ${env.NEXT_PUBLIC_APP_URL}/dashboard/settings.`,
    );
    return;
  }

  await sendTelegramMessage(chatId, "Linked. Send me a message any time.");
}
