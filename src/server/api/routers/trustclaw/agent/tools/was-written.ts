import { z } from "zod";
import { db } from "~/server/clients/db";
import { writtenRow } from "./was-written.schema";

const MAX_TEXTS = 50;

/** What a word of theirs can mean: that very address, or the site's front page. */
function getMeanings(word: string): string[] {
  const text = word
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/[.,;:!?)\]}>"'”’*]+$/u, "");
  const candidate = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  if (!text.includes(".") || !URL.canParse(candidate)) return [];
  const { href, host } = new URL(candidate);
  const other = host.startsWith("www.") ? host.slice(4) : `www.${host}`;
  return [href, `https://${host}/`, `https://${other}/`];
}

/**
 * Whether the user themselves wrote this address, or the name of its site if it
 * is the front page. Labels they tapped are left out: the assistant wrote those.
 */
export async function wasWritten(
  instanceId: string,
  url: URL,
): Promise<boolean> {
  const name = url.host.replace(/^www\./, "");
  const rows = z.array(writtenRow).parse(
    await db.$queryRaw`
      SELECT part->>'text' AS text
      FROM composio_claw_message m
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(m.content) = 'array' THEN m.content ELSE '[]'::jsonb END
      ) AS part
      WHERE m."instanceId" = ${instanceId}
        AND m.role = 'user'
        AND m."messageType" = 'regular'
        AND m.source <> 'cron'
        AND m."contextNote" IS NULL
        AND m."deletedAt" IS NULL
        AND part->>'type' = 'text'
        AND position(${name} IN lower(part->>'text')) > 0
      ORDER BY m."createdAt" DESC
      LIMIT ${MAX_TEXTS}
    `,
  );
  return rows.some(({ text }) =>
    text
      .split(/[\s<>()]+/)
      .some((word) => getMeanings(word).includes(url.href)),
  );
}
