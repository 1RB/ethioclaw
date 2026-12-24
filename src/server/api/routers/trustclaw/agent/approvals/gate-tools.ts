import { createHash } from "crypto";
import moment from "moment";
import type { ToolSet } from "ai";
import { db } from "~/server/clients/db";
import type { MessageSource } from "../setup";
import { toPlainRecordSafe, toPrismaJson } from "../context/build-context";
import { classifyToolCall } from "./classify-tool-call";
import { describeSlug } from "./describe-slug";
import { isTaggedReadOnly } from "./is-tagged-read-only";

const APPROVAL_TTL_HOURS = 72;

interface GateToolsParams {
  tools: ToolSet;
  instanceId: string;
  composioSessionId: string;
  source: MessageSource;
}

function buildTitle(slugs: string[], input: Record<string, unknown>): string {
  const names = [...new Set(slugs.map(describeSlug))].join(" + ");
  const thought = typeof input.thought === "string" ? input.thought.trim() : "";
  return (thought ? `${names}: ${thought}` : names).slice(0, 300);
}

/**
 * Holds outward-facing tool calls until the user approves them. The exact input
 * is stored and later executed verbatim, so what was approved is what runs.
 */
export function gateTools({
  tools,
  instanceId,
  composioSessionId,
  source,
}: GateToolsParams): ToolSet {
  const gated: ToolSet = {};

  for (const [toolName, tool] of Object.entries(tools)) {
    const originalExecute = tool.execute;
    if (!originalExecute) {
      gated[toolName] = tool;
      continue;
    }

    gated[toolName] = {
      ...tool,
      execute: async (...args: Parameters<typeof originalExecute>) => {
        const input = toPlainRecordSafe(args[0]);
        const { needsApproval, slugs } = classifyToolCall(toolName, input);
        const isRead =
          !needsApproval &&
          (await Promise.all(slugs.map(isTaggedReadOnly))).every(Boolean);

        // The mode is read per call so that switching back to "ask" also stops
        // a run that is already going.
        const isAuto =
          !isRead &&
          (
            await db.composioClawInstance.findUnique({
              where: { id: instanceId },
              select: { approvalMode: true },
            })
          )?.approvalMode === "auto";

        if (isRead || isAuto) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the provider's untyped result
          return originalExecute(...args);
        }

        const inputHash = createHash("sha256")
          .update(`${toolName}:${JSON.stringify(input)}`)
          .digest("hex");

        const existing = await db.approval.findFirst({
          where: {
            instanceId,
            inputHash,
            status: "pending",
            expiresAt: { gt: new Date() },
          },
          select: { id: true, title: true },
        });

        const approval =
          existing ??
          (await db.approval.create({
            data: {
              instanceId,
              toolName,
              input: toPrismaJson(input),
              inputHash,
              title: buildTitle(slugs, input),
              slugs,
              composioSessionId,
              source,
              expiresAt: moment().add(APPROVAL_TTL_HOURS, "hours").toDate(),
            },
            select: { id: true, title: true },
          }));

        return {
          status: "approval_required",
          approvalId: approval.id,
          title: approval.title,
          message:
            "NOT executed. The user has been shown an approval card. Do not retry or work around this; tell the user in one sentence what is waiting for their OK.",
        };
      },
    };
  }

  return gated;
}
