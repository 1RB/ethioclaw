import { cookies, headers } from "next/headers";
import { HydrateClient, trpcServer } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { getAssistantName } from "~/lib/greeting";
import { TIMEZONE_COOKIE } from "~/lib/timezone-cookie";
import { auth } from "~/server/auth";
import { ensureInstance } from "~/server/api/routers/trustclaw/ensure-instance";
import { Conversation } from "./_components/conversation/conversation";
import { ConversationSkeleton } from "./_components/conversation/conversation.skeleton";
import { AppShell } from "./_components/shell/app-shell";
import { StartAgain } from "./_components/start-again";
import { getDailyCheck } from "./automations/_components/get-daily-check";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const {
    userId,
    instance: existing,
    onboardingState,
  } = await trpcServer.api.trustclaw.getInstance();
  const instance =
    existing ??
    (await ensureInstance(
      userId,
      cookieStore.get(TIMEZONE_COOKIE)?.value ?? null,
    ));
  if (!instance) return <StartAgain />;
  const assistantName = getAssistantName(onboardingState?.name);
  const user = (await auth.api.getSession({ headers: await headers() }))?.user;

  void trpcServer.api.conversation.history.prefetch({});
  void trpcServer.api.trustclaw.getTodayUsage.prefetch();
  // The doors open from everywhere, so what is in them is on its way from the start.
  void trpcServer.api.trustclaw.getInstance.prefetch();
  void trpcServer.api.trustclaw.getCronJobs.prefetchInfinite({ limit: 100 });
  void trpcServer.api.assistant.getOverview.prefetch();
  void trpcServer.api.assistant.listApprovals.prefetch();
  void trpcServer.api.assistant.listPanels.prefetch();

  return (
    <HydrateClient>
      <AppShell
        assistantName={assistantName}
        accountLabel={
          user?.displayUsername ?? user?.username ?? user?.email ?? ""
        }
        dailyCheck={getDailyCheck()}
        conversation={
          <ErrorBoundary
            message="The conversation couldn't be shown."
            className="h-full items-center justify-center px-4 text-center"
          >
            <HydrationGate fallback={<ConversationSkeleton />}>
              <Conversation
                userId={userId}
                instanceId={instance.id}
                assistantName={assistantName}
              />
            </HydrationGate>
          </ErrorBoundary>
        }
      >
        {children}
      </AppShell>
    </HydrateClient>
  );
}
