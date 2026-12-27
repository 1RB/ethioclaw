import { z } from "zod";
import {
  chatRequest,
  MAX_MESSAGE_CHARS,
  MAX_MESSAGE_FILES,
  MAX_MESSAGE_IMAGES,
  outdatedChatRequest,
  RELOAD_TO_SEND,
} from "~/server/api/routers/conversation/send-message.schema";

const oversized = z.object({
  message: z.union([
    z.object({ text: z.string().min(MAX_MESSAGE_CHARS + 1) }),
    z.object({ images: z.array(z.unknown()).min(MAX_MESSAGE_IMAGES + 1) }),
    z.object({ files: z.array(z.unknown()).min(MAX_MESSAGE_FILES + 1) }),
  ]),
});

/** The body of POST /api/chat, or the answer that says what is wrong with it. */
export async function readChatRequest(
  request: Request,
): Promise<z.output<typeof chatRequest> | Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response("Invalid request body", { status: 400 });
  }

  const parsed = chatRequest.safeParse(body);
  if (parsed.success) return parsed.data;
  if (outdatedChatRequest.safeParse(body).success) {
    return new Response(RELOAD_TO_SEND, { status: 409 });
  }
  return oversized.safeParse(body).success
    ? new Response("This message is too long to send", { status: 413 })
    : new Response("Invalid request body", { status: 400 });
}
