import moment from "moment";
import type { ComposioClawInstance } from "~/generated/prisma/client";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import { storedContent } from "../trustclaw/agent/stored-content.schema";
import type { ChangesOutput } from "./changes.schema";
import { getLiveAct } from "./get-live-act";
import { getLiveLabel } from "./get-live-label";
import { getLiveRunId } from "./get-live-run-id";

/** What is running for this instance, and whether anything waits for a run. */
export async function loadRunState(
  client: Tx,
  instance: Pick<
    ComposioClawInstance,
    "id" | "activeRunId" | "activeRunHeartbeatAt"
  >,
): Promise<Pick<ChangesOutput, "run" | "waiting">> {
  const instanceId = instance.id;
  const waiting = await client.message.findFirst({
    where: { instanceId, needsReply: true },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });

  const runId = getLiveRunId(instance);
  if (!runId) {
    if (waiting) return { run: null, waiting: true };
    const reaction = await client.messageReaction.findFirst({
      where: {
        instanceId,
        actor: "user",
        seenAt: null,
        effectAfter: { lte: moment().toDate() },
      },
      select: { id: true },
    });
    return { run: null, waiting: reaction !== null };
  }

  const reply = await client.message.findFirst({
    where: { instanceId, runId, role: "assistant", runStatus: "running" },
    orderBy: { createdAt: "desc" },
    select: { id: true, content: true, createdAt: true },
  });
  const step = reply
    ? storedContent
        .parse(reply.content)
        .reverse()
        .find(
          (part) =>
            part.type === "dynamic-tool" && part.state === "input-available",
        )
    : undefined;
  return {
    run: {
      runId,
      replyId: reply?.id ?? null,
      label:
        step?.type === "dynamic-tool"
          ? getLiveLabel(step.toolName, step.input)
          : null,
      act:
        step?.type === "dynamic-tool"
          ? getLiveAct(step.toolName, step.input)
          : null,
      startedAt:
        reply?.createdAt ??
        waiting?.createdAt ??
        instance.activeRunHeartbeatAt ??
        new Date(),
    },
    waiting: false,
  };
}
