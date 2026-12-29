import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { loadThreadMessages } from "../conversation/load-thread-messages";
import { listChangesOutput } from "./listChanges.schema";
import { requireInstance } from "./require-instance";

/** Each reply is read with all of its steps, so only so many. */
const MAX_REPLIES = 30;
const MAX_CHANGES = 20;

/** What the latest replies changed in the world, newest first, in the words of their receipts. */
export const listChanges = protectedProcedure
  .output(listChangesOutput)
  .query(async ({ ctx }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const rows = await db.message.findMany({
      where: { instanceId, role: "assistant", deletedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: MAX_REPLIES,
      select: { id: true },
    });
    const messages = await loadThreadMessages(db, {
      instanceId,
      ids: rows.map(({ id }) => id),
    });

    const seen = new Set<string>();
    return messages
      .flatMap(({ id: messageId, createdAt: at, record, parts }) => {
        // Suggestions have a section of their own, and change nothing yet
        const suggestions = new Set(
          parts.flatMap((part) =>
            part.type === "dynamic-tool" && part.toolName === "suggest_action"
              ? [part.toolCallId]
              : [],
          ),
        );
        return (["done", "failed", "uncertain"] as const).flatMap((state) =>
          (record?.[state] ?? [])
            .filter(({ toolCallId }) => !suggestions.has(toolCallId))
            .map(({ toolCallId, text }) => ({
              // A crew member can change several things in one call
              id: `${toolCallId} ${text}`,
              text,
              state,
              messageId,
              at,
            })),
        );
      })
      .reverse()
      .filter(({ id }) => !seen.has(id) && seen.add(id))
      .slice(0, MAX_CHANGES);
  });
