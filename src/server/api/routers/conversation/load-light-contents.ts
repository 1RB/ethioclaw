import { z } from "zod";
import { Prisma } from "~/generated/prisma/client";
import { storedContent } from "../trustclaw/agent/stored-content.schema";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import { messageParts } from "./message-sql";

const lightRow = z.object({ id: z.string(), content: storedContent });
export type LightContent = z.infer<typeof lightRow>["content"];

/**
 * The contents of messages without the bytes of their images and recordings,
 * which would be megabytes for a page that only needs links to them.
 */
export async function loadLightContents(
  client: Tx,
  { instanceId, ids }: { instanceId: string; ids: string[] },
): Promise<Map<string, LightContent>> {
  if (ids.length === 0) return new Map();
  const rows = z.array(lightRow).parse(
    await client.$queryRaw`
      SELECT m.id, (
        SELECT coalesce(jsonb_agg(
          CASE part ->> 'type'
            WHEN 'image' THEN part || '{"image":""}'::jsonb
            WHEN 'audio' THEN part || '{"audio":""}'::jsonb
            ELSE part
          END ORDER BY position
        ), '[]'::jsonb)
        FROM ${messageParts} WITH ORDINALITY AS parts(part, position)
      ) AS content
      FROM composio_claw_message m
      WHERE m."instanceId" = ${instanceId} AND m.id IN (${Prisma.join(ids)})
    `,
  );
  return new Map(rows.map(({ id, content }) => [id, content]));
}
