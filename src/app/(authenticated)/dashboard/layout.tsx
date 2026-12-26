import { cookies } from "next/headers";
import { HydrateClient, trpcServer } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { TooltipProvider } from "~/components/ui/tooltip";
import { getAssistantName } from "~/lib/greeting";
import { TIMEZONE_COOKIE } from "~/lib/timezone-cookie";
import { ensureInstance } from "~/server/api/routers/trustclaw/ensure-instance";
import { Conversation } from "./_components/conversation/conversation";
import { ConversationSkeleton } from "./_components/conversation/conversation.skeleton";
import { AppShell } from "./_components/shell/app-shell";
import { StartAgain } from "./_components/start-again";
import { getDailyCheck } from "./automations/_components/get-daily-check";
import { SIDEBAR_SMALL_COOKIE } from "./_components/shell/shell-preferences";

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

  void trpcServer.api.conversation.history.prefetch({});
  void trpcServer.api.trustclaw.getTodayUsage.prefetch();
  // Info opens from every screen, so its content is on its way from the start.
  void trpcServer.api.assistant.getOverview.prefetch();
  void trpcServer.api.assistant.listApprovals.prefetch();
  void trpcServer.api.assistant.listPanels.prefetch();

  return (
    <TooltipProvider>
      <HydrateClient>
        <AppShell
          initialSidebarSmall={
            cookieStore.get(SIDEBAR_SMALL_COOKIE)?.value === "1"
          }
          dailyCheck={getDailyCheck()}
          conversation={
            <ErrorBoundary>
              <HydrationGate fallback={<ConversationSkeleton />}>
                <Conversation
                  userId={userId}
                  instanceId={instance.id}
                  assistantName={getAssistantName(onboardingState?.name)}
                />
              </HydrationGate>
            </ErrorBoundary>
          }
        >
          {children}
        </AppShell>
      </HydrateClient>
    </TooltipProvider>
  );
}
