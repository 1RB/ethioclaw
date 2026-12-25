import moment from "moment";
import { Prisma } from "~/generated/prisma/client";
import { getStaleCutoff } from "../trustclaw/agent/run-status";

/** A time as the message table stores it, whatever the database's time zone. */
export function sqlTime(date: Date): Prisma.Sql {
  return Prisma.sql`${moment.utc(date).format("YYYY-MM-DDTHH:mm:ss.SSS")}::timestamp`;
}

/**
 * Whether the row `m` of composio_claw_message is part of the thread. Left out
 * are replies that another one took the place of, messages that were unsent
 * before a reply took them, scheduled replies until they are finished, and the
 * outcomes of approvals from before those had rows of their own.
 */
export function isInThread(): Prisma.Sql {
  return Prisma.sql`(
    m."messageType" = 'regular'
    AND m."replacedAt" IS NULL
    AND NOT (m."deletedAt" IS NOT NULL AND m."answeredById" IS NULL)
    AND NOT (
      m.source = 'cron' AND m.role = 'assistant' AND m."runStatus" = 'running'
      AND m."heartbeatAt" >= ${sqlTime(getStaleCutoff())}
    )
    AND NOT (
      m.role = 'assistant' AND m."turnId" IS NULL AND m."runId" IS NULL
      AND (
        jsonb_path_exists(m.content, '$[*].toolCallId ? (@ starts with "approval-")')
        OR jsonb_path_exists(m.content, '$[0].text ? (@ starts with "Skipped, as you asked: ")')
      )
    )
  )`;
}

/** The parts of the row `m`, or none if its content isn't a list. */
export const messageParts = Prisma.sql`jsonb_array_elements(
  CASE jsonb_typeof(m.content) WHEN 'array' THEN m.content ELSE '[]'::jsonb END
)`;
