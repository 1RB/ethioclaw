import moment from "moment";
import { toPrismaJson } from "../context/build-context";
import { withInstanceLock } from "../conversation/with-instance-lock";
import { buildTitle } from "./build-title";
import type { GateContext } from "./gate-context";
import { hashCall } from "./hash-call";
import { stripLegacyTitle } from "./strip-legacy-title";
import { touchMessages } from "./touch-messages";

const APPROVAL_TTL_HOURS = 72;

export interface HeldCallRequest {
  toolName: string;
  input: Record<string, unknown>;
  slugs: string[];
  composioSessionId: string;
}

export type HeldCallResult =
  | { status: "held"; approvalId: string; title: string }
  /** A newer message arrived, or this run lost its reply. Nothing was created. */
  | { status: "skipped" };

/**
 * Creates the approval for a held call, or points the undecided one with the
 * same input at this reply. Takes the lock itself, and first checks that the
 * reply still belongs to the run and that no newer user message waits. An edit
 * therefore never leaves behind a request made from the old text.
 */
export async function createOrReuseApproval(
  { instanceId, replyId, runId, turnId, source }: GateContext,
  { toolName, input, slugs, composioSessionId }: HeldCallRequest,
): Promise<HeldCallResult> {
  const inputHash = hashCall(toolName, input);

  return withInstanceLock(instanceId, async (tx) => {
    const reply = await tx.message.findFirst({
      where: { id: replyId, instanceId, runId, replacedAt: null },
      select: { id: true },
    });
    if (!reply) return { status: "skipped" };

    // A scheduled run belongs to no turn and isn't meant by what they type.
    const newer =
      turnId === null
        ? null
        : await tx.message.findFirst({
            where: {
              instanceId,
              role: "user",
              messageType: "regular",
              needsReply: true,
            },
            select: { id: true },
          });
    if (newer) return { status: "skipped" };

    const existing = await tx.approval.findFirst({
      where: {
        instanceId,
        inputHash,
        status: "pending",
        expiresAt: { gt: new Date() },
      },
      select: { id: true, title: true, messageId: true },
    });
    if (existing) {
      await tx.approval.update({
        where: { id: existing.id },
        data: { messageId: replyId, composioSessionId },
      });
      await touchMessages(tx, {
        instanceId,
        ids: [replyId, ...(existing.messageId ? [existing.messageId] : [])],
      });
      return {
        status: "held",
        approvalId: existing.id,
        title: stripLegacyTitle(existing.title, slugs),
      };
    }

    const { id: approvalId, title } = await tx.approval.create({
      data: {
        instanceId,
        toolName,
        input: toPrismaJson(input),
        inputHash,
        title: buildTitle(slugs, input),
        slugs,
        composioSessionId,
        source,
        messageId: replyId,
        expiresAt: moment().add(APPROVAL_TTL_HOURS, "hours").toDate(),
      },
      select: { id: true, title: true },
    });
    await touchMessages(tx, { instanceId, ids: [replyId] });
    return { status: "held", approvalId, title };
  });
}
