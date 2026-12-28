import { after, NextResponse } from "next/server";
import { Prisma } from "~/generated/prisma/client";
import { z } from "zod";
import { db } from "~/server/clients/db";
import { runPostRunTasks } from "~/server/api/routers/trustclaw/agent/compaction/run-post-run-tasks";
import { computeNextRunSafe } from "~/server/api/routers/trustclaw/agent/tools/cron-utils";
import { handOver } from "~/server/api/routers/trustclaw/agent/conversation/hand-over";
import { hasPendingApproval } from "~/server/api/routers/trustclaw/agent/conversation/has-pending-approval";
import {
  runScheduled,
  type ScheduledOutcome,
  type SkippedOutcome,
} from "~/server/api/routers/trustclaw/agent/conversation/run-scheduled";
import { deliverReply } from "~/server/api/routers/trustclaw/agent/telegram/deliver-reply";
import { notifyInstance } from "~/server/push/notify-instance";
import { countRun } from "~/server/worker/count-runs";
import { authorizeCron } from "../authorize";
import { createRunningLock } from "../running-lock";
import { executeJobInput, cronJobRow, type CronJobRow } from "./route.schema";
import { startLockHeartbeat } from "./start-lock-heartbeat";
import { takeOverJobs } from "./take-over-jobs";

const RELEASE_ATTEMPTS = 3;

async function loadJobsFromDb(jobIds: string[]) {
  const rows = z.array(cronJobRow).parse(
    await db.$queryRaw`
      SELECT
        cj.id,
        cj."instanceId",
        cj.expression,
        cj.prompt,
        cj.timezone,
        cj."lockedBy",
        ci."telegramChatId"
      FROM composio_claw_cron_job cj
      JOIN composio_claw_instance ci ON cj."instanceId" = ci.id
      WHERE cj.id IN (${Prisma.join(jobIds)})
    `,
  );

  return rows;
}

async function releaseJobLocks(
  jobs: CronJobRow[],
  invocationId: string,
  now: Date,
  outcome: ScheduledOutcome | SkippedOutcome | null,
) {
  const error = getError(outcome) ?? null;
  const wasSkipped = outcome?.type === "skipped";
  const values = jobs.map((job) => {
    const nextRunAt = computeNextRunSafe(job.expression, job.timezone);
    return nextRunAt
      ? Prisma.sql`(${job.id}, ${nextRunAt}::timestamptz)`
      : Prisma.sql`(${job.id}, NULL::timestamptz)`;
  });

  await db.$queryRaw`
    UPDATE composio_claw_cron_job AS cj
    SET
      "lastRunAt" = CASE WHEN ${error}::text IS NULL AND NOT ${wasSkipped}::boolean THEN ${now}::timestamptz ELSE cj."lastRunAt" END,
      "nextRunAt" = v."nextRunAt"::timestamptz,
      "lockedAt" = NULL,
      "lockedBy" = NULL,
      "lastError" = CASE WHEN ${wasSkipped}::boolean THEN cj."lastError" ELSE ${error}::text END
    FROM (VALUES ${Prisma.join(values)}) AS v(id, "nextRunAt")
    WHERE cj.id = v.id
      AND cj."lockedBy" = ${invocationId}
  `;
}

/** A finished job that stays locked runs again, so one failed write isn't the end. */
async function releaseJobs(...params: Parameters<typeof releaseJobLocks>) {
  for (let attempt = 1; ; attempt++) {
    try {
      await releaseJobLocks(...params);
      return;
    } catch (error) {
      console.error("[cron/execute] lock release failed:", error);
      if (attempt === RELEASE_ATTEMPTS) return;
      await new Promise((resolve) => setTimeout(resolve, attempt * 500));
    }
  }
}

async function runJobs(
  jobs: CronJobRow[],
): Promise<ScheduledOutcome | SkippedOutcome | null> {
  try {
    return await runScheduled({
      instanceId: jobs[0]!.instanceId,
      // Combine all prompts into a single user message
      prompt: jobs
        .map((j) => `<scheduled-task>\n${j.prompt}\n</scheduled-task>`)
        .join("\n\n"),
    });
  } catch (error) {
    console.error("[cron/execute] job execution failed:", error);
    return null;
  }
}

function getError(
  outcome: ScheduledOutcome | SkippedOutcome | null,
): string | undefined {
  if (!outcome) return "Scheduled task execution failed";
  if (outcome.type === "skipped") return undefined;
  return outcome.status === "complete"
    ? undefined
    : "It broke off before it was finished";
}

/** Nothing here says anything about the jobs, which are released already. */
async function followUp(
  { instanceId, telegramChatId }: CronJobRow,
  { replyId, status, isQueued, contextTokens }: ScheduledOutcome,
) {
  try {
    // Linked chats get the reply itself, with a link to what waits.
    if (telegramChatId) await deliverReply({ instanceId, replyId });
    else {
      const isHeld = await hasPendingApproval(instanceId, replyId);
      if (isHeld || status === "complete") {
        await notifyInstance({
          instanceId,
          reason: isHeld ? "approval" : "reply_finished",
          messageId: replyId,
        });
      }
    }
  } catch (error) {
    console.error("[cron/execute] telling the user failed:", error);
  }
  // A process of its own, since this one may have little time left.
  if (isQueued) await handOver(instanceId);
  if (contextTokens > 0) await runPostRunTasks(instanceId, contextTokens);
}

/** Only a linked chat hears of it. The app shows the note by itself. */
async function deliverNote(
  { instanceId, telegramChatId }: CronJobRow,
  { noteId }: SkippedOutcome,
) {
  if (telegramChatId && noteId) {
    await deliverReply({ instanceId, replyId: noteId });
  }
}

async function executeJobs(
  jobs: CronJobRow[],
  invocationId: string,
  nowOverride?: string,
) {
  const now = nowOverride ? new Date(nowOverride) : new Date();
  const stopHeartbeat = startLockHeartbeat(
    jobs.map(({ id }) => id),
    invocationId,
  );
  const outcome = await runJobs(jobs).finally(stopHeartbeat);
  await releaseJobs(jobs, invocationId, now, outcome);
  if (outcome?.type === "skipped") {
    await deliverNote(jobs[0]!, outcome);
  } else if (outcome) await followUp(jobs[0]!, outcome);
}

export const maxDuration = 300;

export async function POST(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;

  const body: unknown = await request.json();
  const parsed = executeJobInput.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { jobIds, invocationId, nowOverride } = parsed.data;

  const jobs = await loadJobsFromDb(jobIds);

  if (jobs.length === 0) {
    return NextResponse.json({ error: "No jobs found" }, { status: 404 });
  }

  // Only one process gets them, also if this request was sent to two.
  const ownId = createRunningLock();
  const ownIds = await takeOverJobs(jobIds, { from: invocationId, to: ownId });
  const validJobs = jobs.filter(({ id }) => ownIds.has(id));

  if (validJobs.length === 0) {
    return NextResponse.json(
      { error: "Another process has all of these jobs" },
      { status: 403 },
    );
  }

  after(countRun(executeJobs(validJobs, ownId, nowOverride)));

  return NextResponse.json(
    { status: "accepted", jobCount: validJobs.length },
    { status: 202 },
  );
}
