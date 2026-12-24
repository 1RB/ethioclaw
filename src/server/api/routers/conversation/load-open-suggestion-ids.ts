import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";

/** As many as `suggest_action` lets be open at once. */
const MAX_OPEN = 20;

export async function loadOpenSuggestionIds(
  client: Tx,
  instanceId: string,
): Promise<string[]> {
  const rows = await client.suggestion.findMany({
    where: { instanceId, status: "open" },
    orderBy: { createdAt: "desc" },
    take: MAX_OPEN,
    select: { id: true },
  });
  return rows.map(({ id }) => id);
}
