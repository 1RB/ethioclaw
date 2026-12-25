import { protectedProcedure } from "~/server/api/trpc";
import { getAssistantName } from "~/lib/greeting";
import { db } from "~/server/clients/db";
import { briefSections } from "../trustclaw/agent/tools/brief-publish.schema";
import { getOverviewOutput } from "./getOverview.schema";
import { requireInstance } from "./require-instance";

export const getOverview = protectedProcedure
  .output(getOverviewOutput)
  .query(async ({ ctx }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    const [brief, suggestions, nextJob, briefJob, onboarding, user] =
      await Promise.all([
        db.brief.findFirst({
          where: { instanceId },
          orderBy: { createdAt: "desc" },
          select: { id: true, headline: true, sections: true, createdAt: true },
        }),
        db.suggestion.findMany({
          where: { instanceId, status: "open" },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            detail: true,
            actionLabel: true,
            prompt: true,
            createdAt: true,
          },
        }),
        db.cronJob.findFirst({
          where: { instanceId, enabled: true, nextRunAt: { not: null } },
          orderBy: { nextRunAt: "asc" },
          select: { prompt: true, nextRunAt: true, kind: true },
        }),
        db.cronJob.findFirst({
          where: { instanceId, kind: "brief", enabled: true },
          select: { id: true },
        }),
        db.onboardingState.findUnique({
          where: { userId: ctx.session.user.id },
          select: { name: true, emoji: true },
        }),
        db.user.findUnique({
          where: { id: ctx.session.user.id },
          select: { name: true, timezone: true },
        }),
      ]);

    const sections = briefSections.safeParse(brief?.sections);

    return {
      userName: user?.name ?? "",
      timezone: user?.timezone ?? "UTC",
      assistantName: getAssistantName(onboarding?.name),
      brief:
        brief && sections.success
          ? { ...brief, sections: sections.data }
          : null,
      suggestions,
      nextJob,
      briefScheduled: briefJob !== null,
    };
  });
