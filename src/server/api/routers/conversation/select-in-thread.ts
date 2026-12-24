import { z } from "zod";
import { Prisma } from "~/generated/prisma/client";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import { isInThread } from "./message-sql";

const idRow = z.object({ id: z.string() });

/** Those of the ids that are messages of this instance's thread. */
export async function selectInThread(
  client: Tx,
  { instanceId, ids }: { instanceId: string; ids: string[] },
): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = z.array(idRow).parse(
    await client.$queryRaw`
      SELECT m.id FROM composio_claw_message m
      WHERE m."instanceId" = ${instanceId}
        AND m.id IN (${Prisma.join(ids)})
        AND ${isInThread()}
    `,
  );
  return rows.map(({ id }) => id);
}
