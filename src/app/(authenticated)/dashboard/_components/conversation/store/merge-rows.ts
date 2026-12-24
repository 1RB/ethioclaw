import type { ThreadMessage } from "~/server/api/routers/conversation/thread-message";

export type Rows = Map<string, ThreadMessage>;

/**
 * Takes over what the server sent. The newest version of a message wins, and one
 * that didn't change keeps its identity, so its row doesn't render again. Returns
 * the same map if nothing changed.
 */
export function mergeRows(rows: Rows, incoming: ThreadMessage[]): Rows {
  let next = rows;
  for (const message of incoming) {
    const current = next.get(message.id);
    if (current) {
      const isOlder = message.updatedAt.getTime() < current.updatedAt.getTime();
      // Some of it depends on other rows and on time, so the same version can
      // still say something new.
      if (isOlder || JSON.stringify(message) === JSON.stringify(current)) {
        continue;
      }
    }
    if (next === rows) next = new Map(rows);
    next.set(message.id, message);
  }
  return next;
}

export function removeRows(rows: Rows, ids: string[]): Rows {
  if (!ids.some((id) => rows.has(id))) return rows;
  const next = new Map(rows);
  ids.forEach((id) => next.delete(id));
  return next;
}
