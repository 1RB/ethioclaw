import { after, NextResponse } from "next/server";
import { Prisma } from "~/generated/prisma/client";
import { z } from "zod";
import { db } from "~/server/clients/db";
import { computeNextRunSafe } from "~/server/api/routers/trustclaw/agent/tools/cron-utils";
import { hasPendingApproval } from "~/server/api/routers/trustclaw/agent/conversation/has-pending-approval";
import { runScheduled } from "~/server/api/routers/trustclaw/agent/conversation/run-scheduled";
import { deliverReply } from "~/server/api/routers/trustclaw/agent/telegram/deliver-reply";
import { notifyInstance } from "~/server/push/notify-instance";
import { authorizeCron } from "../authorize";
import { executeJobInput, cronJobRow, type CronJobRow } from "./route.schema";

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
  error?: string,
) {
  const values = jobs.map((job) => {
    const nextRunAt = computeNextRunSafe(job.expression, job.timezone);
    return nextRunAt
      ? Prisma.sql`(${job.id}, ${nextRunAt}::timestamptz)`
      : Prisma.sql`(${job.id}, NULL::timestamptz)`;
  });

  await db.$queryRaw`
    UPDATE composio_claw_cron_job AS cj
    SET
      "lastRunAt" = CASE WHEN ${error ?? null}::text IS NULL THEN ${now}::timestamptz ELSE cj."lastRunAt" END,
      "nextRunAt" = v."nextRunAt"::timestamptz,
      "lockedAt" = NULL,
      "lockedBy" = NULL,
      "lastError" = ${error ?? null}
    FROM (VALUES ${Prisma.join(values)}) AS v(id, "nextRunAt")
    WHERE cj.id = v.id
      AND cj."lockedBy" = ${invocationId}
  `;
}

async function executeJobs(
  jobs: CronJobRow[],
  invocationId: string,
  nowOverride?: string,
) {
  const now = nowOverride ? new Date(nowOverride) : new Date();
  const instanceId = jobs[0]!.instanceId;
  const telegramChatId = jobs[0]!.telegramChatId;

  try {
    // Combine all prompts into a single user message
    const combinedMessage = jobs
      .map((j) => `<scheduled-task>\n${j.prompt}\n</scheduled-task>`)
      .join("\n\n");

    const { replyId, status } = await runScheduled({
      instanceId,
      prompt: combinedMessage,
    });

    // Release all job locks in a single query (each gets its own nextRunAt)
    await releaseJobLocks(
      jobs,
      invocationId,
      now,
      status === "complete" ? undefined : "It broke off before it was finished",
    );

    // Linked chats get the reply itself, with a link to what waits.
    if (telegramChatId) await deliverReply({ instanceId, replyId });
    else if (await hasPendingApproval(instanceId, replyId)) {
      await notifyInstance({
        instanceId,
        reason: "approval",
        messageId: replyId,
      });
    }
  } catch (error) {
    console.error("[cron/execute] job execution failed:", error);

    try {
      await releaseJobLocks(
        jobs,
        invocationId,
        now,
        "Scheduled task execution failed",
      );
    } catch (releaseError) {
      console.error("[cron/execute] lock release failed:", releaseError);
    }
  }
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

  // Filter to jobs with valid fencing tokens
  const validJobs = jobs.filter((job) => job.lockedBy === invocationId);

  if (validJobs.length === 0) {
    return NextResponse.json(
      { error: "Fencing token mismatch for all jobs" },
      { status: 403 },
    );
  }

  after(executeJobs(validJobs, invocationId, nowOverride));

  return NextResponse.json(
    { status: "accepted", jobCount: validJobs.length },
    { status: 202 },
  );
}
