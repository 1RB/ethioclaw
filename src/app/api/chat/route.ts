import { TRPCError } from "@trpc/server";
import { after } from "next/server";
import { getLiveRunId } from "~/server/api/routers/conversation/get-live-run-id";
import { loadThreadMessages } from "~/server/api/routers/conversation/load-thread-messages";
import type { ChatAccepted } from "~/server/api/routers/conversation/send-message.schema";
import { encodeWireEvent } from "~/server/api/routers/conversation/wire";
import { claimConversation } from "~/server/api/routers/trustclaw/agent/conversation/claim-conversation";
import { receiveMessage } from "~/server/api/routers/trustclaw/agent/conversation/receive-message";
import { dispatchRun } from "~/server/api/routers/trustclaw/agent/conversation/dispatch-run";
import { getStreamContext } from "~/server/api/routers/trustclaw/agent/conversation/stream-store";
import { withInstanceLock } from "~/server/api/routers/trustclaw/agent/conversation/with-instance-lock";
import { db } from "~/server/clients/db";
import { isChatClosed } from "~/server/api/routers/trustclaw/ai-limit/is-chat-closed";
import { CHAT_CLOSED_STATUS } from "~/server/api/routers/conversation/send-message.schema";
import { readChatRequest } from "./read-chat-request";
import { requireInstanceId } from "./require-instance-id";
import { streamResponse } from "./stream-response";

/** How long to wait for the process that is producing a stream to answer. */
const RESUME_TIMEOUT_MS = 3_000;

export const maxDuration = 300;

function accepted(body: ChatAccepted): Response {
  return Response.json(body, { status: 202 });
}

/**
 * Stores a message, or with `kick` only asks for what waits to be answered. The
 * request that gets to run answers with a stream, every other one with 202.
 */
export async function POST(request: Request) {
  const instanceId = await requireInstanceId(request);
  if (instanceId instanceof Response) return instanceId;

  const body = await readChatRequest(request);
  if (body instanceof Response) return body;
  const message = "message" in body ? body.message : null;

  if (message && (await isChatClosed(instanceId, message))) {
    return new Response(null, { status: CHAT_CLOSED_STATUS });
  }

  const runId = crypto.randomUUID();
  let result;
  try {
    result = await withInstanceLock(instanceId, async (tx, instance) =>
      message
        ? receiveMessage(tx, instance, { ...message, source: "web" }, runId)
        : {
            status: "stored" as const,
            isClaimed: await claimConversation(tx, instance, runId),
          },
    );
  } catch (error) {
    if (error instanceof TRPCError && error.code === "CONFLICT") {
      return new Response(error.message, { status: 409 });
    }
    throw error;
  }
  if (result.status === "not_found") {
    return new Response("What this refers to is gone", { status: 400 });
  }
  if (result.status === "already_started") return accepted(result);

  // Started before anything else can fail: the conversation is claimed already.
  const run = result.isClaimed ? await dispatchRun(instanceId, runId) : null;
  if (run) after(run.done);

  const [saved = null] = message
    ? await loadThreadMessages(db, { instanceId, ids: [message.id] }).catch(
        (error) => {
          console.error("[chat] reading the sent message failed:", error);
          return [];
        },
      )
    : [];
  if (!run) return accepted({ status: "queued", message: saved });

  // Another run has the conversation by now. This browser finds it by itself.
  if (!run.events) return accepted({ status: "queued", message: saved });

  const { events } = run;
  const reader = events.getReader();
  return streamResponse(
    new ReadableStream<string>({
      start: (controller) => {
        if (saved) {
          controller.enqueue(
            encodeWireEvent({ type: "saved", message: saved }),
          );
        }
      },
      pull: async (controller) => {
        const { done, value } = await reader.read();
        if (done) controller.close();
        else controller.enqueue(value);
      },
      cancel: (reason) => reader.cancel(reason),
    }),
    run.runId,
  );
}

/** Follows a run that is alive, from its start. 204 if that isn't possible. */
export async function GET(request: Request) {
  const instanceId = await requireInstanceId(request);
  if (instanceId instanceof Response) return instanceId;

  const runId = new URL(request.url).searchParams.get("runId");
  if (!runId) return new Response("Missing runId", { status: 400 });
  const instance = await db.composioClawInstance.findUniqueOrThrow({
    where: { id: instanceId },
    select: { activeRunId: true, activeRunHeartbeatAt: true },
  });
  const streamContext = getStreamContext();
  if (getLiveRunId(instance) !== runId || !streamContext) {
    return new Response(null, { status: 204 });
  }

  // Resuming never settles when the process behind the stream was killed.
  const stream = await Promise.race([
    streamContext.resumeExistingStream(runId).catch((error) => {
      console.error("[chat] following the stream failed:", error);
      return null;
    }),
    new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), RESUME_TIMEOUT_MS),
    ),
  ]);
  return stream
    ? streamResponse(stream, runId)
    : new Response(null, { status: 204 });
}
