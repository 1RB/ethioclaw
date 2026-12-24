import { smoothStream, UI_MESSAGE_STREAM_HEADERS } from "ai";
import { z } from "zod";
import { auth } from "~/server/auth";
import { db } from "~/server/clients/db";
import { getActiveRun } from "~/server/api/routers/trustclaw/agent/active-run";
import { RunConflictError } from "~/server/api/routers/trustclaw/agent/run-conflict-error";
import { prepareAgentRun } from "~/server/api/routers/trustclaw/agent/setup";
import type { StoredUserPart } from "~/server/api/routers/trustclaw/agent/stored-content.schema";
import { trackStreamingRun } from "./track-streaming-run";
import { getStreamContext } from "./stream-store";
import { TRPCError } from "@trpc/server";

/** How long to wait for the process that is producing a stream to answer. */
const RESUME_TIMEOUT_MS = 3_000;

const chatRequestBody = z.object({
  messages: z.array(
    z.object({
      // Becomes the row's id, so a message that is sent twice is recorded once.
      id: z
        .string()
        .regex(/^[\w-]{16,64}$/)
        .optional()
        .catch(undefined),
      role: z.enum(["user", "assistant", "system"]),
      content: z.string().optional(),
      parts: z.array(z.record(z.unknown())).optional(),
    }),
  ),
});

async function getAuthenticatedInstance(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  const userId = session.user.id;
  const instance = await db.composioClawInstance.findUnique({
    where: { userId },
    select: { id: true, userId: true },
  });

  if (!instance) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }

  return { userId, instanceId: instance.id };
}

export const maxDuration = 60;

export async function POST(request: Request) {
  const authResult = await getAuthenticatedInstance(request);
  if (!authResult) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { instanceId } = authResult;

  const body = chatRequestBody.safeParse(await request.json());
  if (!body.success) {
    return new Response("Invalid request body", { status: 400 });
  }

  const lastUserMessage = [...body.data.messages]
    .reverse()
    .find((m) => m.role === "user");

  // Extract text and image parts from the message
  let userText = "";
  const userContentParts: StoredUserPart[] = [];

  if (lastUserMessage?.parts) {
    for (const part of lastUserMessage.parts) {
      if (
        typeof part === "object" &&
        part !== null &&
        "type" in part
      ) {
        if (part.type === "text" && "text" in part && typeof part.text === "string") {
          userText += part.text + "\n";
          userContentParts.push({ type: "text", text: part.text });
        } else if (part.type === "image" && "image" in part && typeof part.image === "string") {
          userContentParts.push({ type: "image", image: part.image });
        } else if (part.type === "audio" && "audio" in part && typeof part.audio === "string") {
          userContentParts.push({ type: "audio", audio: part.audio });
        }
      }
    }
  }

  // Fallback to legacy content field
  if (!userText.trim() && lastUserMessage?.content) {
    userText = lastUserMessage.content;
  }

  if (!userText.trim() && userContentParts.length === 0) {
    return new Response("Empty message", { status: 400 });
  }

  const streamId = crypto.randomUUID();
  const run = trackStreamingRun(instanceId, streamId);

  let prepareResult;
  try {
    prepareResult = await prepareAgentRun({
      instanceId,
      userMessage: userText.trim(),
      userContentParts,
      userMessageId: lastUserMessage?.id,
      source: "web",
      runId: streamId,
      onSettled: run.end,
    });
  } catch (error) {
    if (error instanceof RunConflictError) {
      return new Response(error.message, { status: 409 });
    }
    throw error;
  }

  const { agent, messages, replyId } = prepareResult.result;
  await run.start(replyId);

  // agent.stream() returns streamText() result - supports toUIMessageStreamResponse
  // It stops when the client disconnects, or when any visit asks it to by id.
  const result = await agent.stream({
    prompt: messages,
    experimental_transform: smoothStream(),
    abortSignal: AbortSignal.any([request.signal, run.stopSignal]),
  });

  const streamContext = getStreamContext();
  return result.toUIMessageStreamResponse({
    headers: {
      "X-Stream-Id": streamId,
    },
    // Gives the reply its row's id in the browser too. The SDK only sends an id
    // when it is told about earlier messages.
    originalMessages: [],
    generateMessageId: () => replyId,
    ...(streamContext
      ? {
          consumeSseStream: ({ stream }) => {
            streamContext
              .createNewResumableStream(streamId, () => stream)
              .catch((error) =>
                console.error("[chat] publishing the stream failed:", error),
              );
          },
        }
      : {}),
  });
}

export async function GET(request: Request) {
  const authResult = await getAuthenticatedInstance(request);

  const { instanceId } = authResult;
  const url = new URL(request.url);
  const streamId = url.searchParams.get("streamId");

  if (!streamId) {
    return new Response("Missing streamId", { status: 400 });
  }

  const active = await getActiveRun(instanceId);
  if (active?.streamId !== streamId) {
    return new Response("Stream not found or not yours", { status: 404 });
  }

  const streamContext = getStreamContext();
  if (!streamContext) {
    return new Response("Stream resumption not available", { status: 204 });
  }
  // Resuming never settles when the process behind the stream was killed.
  const stream = await Promise.race([
    streamContext.resumeExistingStream(streamId),
    new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), RESUME_TIMEOUT_MS),
    ),
  ]);
  if (!stream) {
    return new Response("Stream already completed", { status: 204 });
  }

  return new Response(stream.pipeThrough(new TextEncoderStream()), {
    headers: UI_MESSAGE_STREAM_HEADERS,
  });
}
