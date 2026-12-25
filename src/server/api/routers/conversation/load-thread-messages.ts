import {
  getTurnRecords,
  type TurnTarget,
} from "../trustclaw/agent/conversation/get-turn-records";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import { loadLightContents } from "./load-light-contents";
import { selectInThread } from "./select-in-thread";
import type { ThreadMessage } from "./thread-message";
import {
  threadRowSelect,
  type ThreadMessageRow,
} from "./thread-message-select";
import { toThreadMessageFromParts } from "./to-thread-message";

function getTarget(
  row: Pick<ThreadMessageRow, "id" | "role" | "turnId">,
): TurnTarget | null {
  if (row.turnId) return { turnId: row.turnId };
  return row.role === "assistant" ? { replyId: row.id } : null;
}

function getTargetKey(target: TurnTarget): string {
  return "turnId" in target ? `turn ${target.turnId}` : `reply ${target.replyId}`;
}

/**
 * Loads messages of this instance by id with all that `toThreadMessage` needs,
 * oldest first. Ids that aren't in the thread are left out. Pass `db` or, inside
 * the lock, the transaction.
 */
export async function loadThreadMessages(
  client: Tx,
  { instanceId, ids }: { instanceId: string; ids: string[] },
): Promise<ThreadMessage[]> {
  const shownIds = await selectInThread(client, { instanceId, ids });
  if (shownIds.length === 0) return [];

  // The rows come first: content that is newer than its `updatedAt` is sent
  // again, while older content would stay on screen.
  const rows = await client.message.findMany({
    where: { instanceId, id: { in: shownIds } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: threadRowSelect,
  });
  const contents = await loadLightContents(client, { instanceId, ids: shownIds });

  const quotedIds = [...new Set(rows.flatMap((row) => row.quotedMessageId ?? []))];
  const quoted = new Map(
    quotedIds.length === 0
      ? []
      : (
          await client.message.findMany({
            where: { instanceId, id: { in: quotedIds } },
            select: { id: true, role: true, deletedAt: true },
          })
        ).map((row) => [row.id, row] as const),
  );

  const targets = new Map(
    rows.flatMap((row) => {
      const target = getTarget(row);
      return target ? [[getTargetKey(target), target] as const] : [];
    }),
  );
  const records =
    targets.size === 0
      ? []
      : await getTurnRecords(client, {
          instanceId,
          targets: [...targets.values()],
        });
  const turns = new Map(
    [...targets.keys()].map((key, index) => [key, records[index]] as const),
  );

  return rows.map((row) => {
    const target = getTarget(row);
    return toThreadMessageFromParts(row, contents.get(row.id) ?? [], {
      turn: (target && turns.get(getTargetKey(target))) ?? null,
      quoted: quoted.get(row.quotedMessageId ?? "") ?? null,
    });
  });
}
