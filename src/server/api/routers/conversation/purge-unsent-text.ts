import moment from "moment";
import { db } from "~/server/clients/db";
import { deleteFiles } from "~/server/files/delete-files";
import { storedContent } from "../trustclaw/agent/stored-content.schema";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { sqlTime } from "./message-sql";

/** Longer than Undo is offered, so that restoring in time always works. */
const KEEP_MS = 30_000;

/**
 * Clears the text of messages that were unsent a while ago for good, with their
 * files, earlier versions, the notes that repeat it and the quotes of it. Rows stay,
 * since Activity and usage are read from them. Pass `since` to look only at
 * rows touched after that, which is cheap enough for every poll.
 */
export async function purgeUnsentText(
  instanceId: string,
  since?: Date,
): Promise<void> {
  const cutoff = moment().subtract(KEEP_MS, "ms").toDate();
  const candidates = await db.message.findMany({
    where: {
      instanceId,
      deletedAt: { lt: cutoff },
      content: { not: [] },
      ...(since && { updatedAt: { gte: since } }),
    },
    select: { id: true },
  });
  if (candidates.length === 0) return;

  const fileIds = await withInstanceLock(instanceId, async (tx) => {
    // Asked again under the lock, as one of them may just have been restored.
    const rows = await tx.message.findMany({
      where: {
        instanceId,
        id: { in: candidates.map(({ id }) => id) },
        deletedAt: { lt: cutoff },
      },
      select: { id: true, content: true },
    });
    const ids = rows.map(({ id }) => id);
    if (ids.length === 0) return [];

    await tx.message.updateMany({
      where: { instanceId, id: { in: ids } },
      data: { content: [], contextNote: null, quotedText: null },
    });
    await tx.messageRevision.updateMany({
      where: { messageId: { in: ids } },
      data: { content: [] },
    });
    await tx.message.updateMany({
      where: { instanceId, quotedMessageId: { in: ids } },
      data: { quotedText: null },
    });
    await tx.$executeRaw`
      UPDATE composio_claw_message m
      SET content = '[]'::jsonb, "contextNote" = NULL, "needsReply" = false,
        "updatedAt" = ${sqlTime(new Date())}
      WHERE m."instanceId" = ${instanceId}
        AND m."messageType" = 'note'
        AND EXISTS (
          SELECT 1 FROM unnest(${ids}::text[]) AS gone(id)
          WHERE starts_with(m.id, 'edit-' || gone.id || '-')
        )
    `;
    return rows.flatMap(({ content }) =>
      storedContent
        .parse(content)
        .flatMap((part) => (part.type === "file" ? [part.fileId] : [])),
    );
  });
  await deleteFiles(instanceId, fileIds);
}
