import { cookies } from "next/headers";
import { HydrateClient, trpcServer } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { TooltipProvider } from "~/components/ui/tooltip";
import { Conversation } from "./_components/conversation/conversation";
import { ConversationSkeleton } from "./_components/conversation/conversation.skeleton";
import { AppShell } from "./_components/shell/app-shell";
import { getDailyCheck } from "./automations/_components/get-daily-check";
import { INFO_CLOSED_COOKIE } from "./_components/shell/info-preference";

/** The name can be saved as an empty text, too. */
function getAssistantName(name = ""): string {
  return name.trim() === "" ? "EthioClaw" : name.trim();
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { instance, onboardingState } =
    await trpcServer.api.trustclaw.getInstance();

  // Onboarding runs full screen until there is an assistant to talk to.
  if (!instance) {
    return <main className="h-dvh overflow-y-auto">{children}</main>;
  }

  void trpcServer.api.conversation.history.prefetch({});
  // Info opens from every screen, so its content is on its way from the start.
  void trpcServer.api.assistant.getOverview.prefetch();
  void trpcServer.api.assistant.listApprovals.prefetch();
  void trpcServer.api.assistant.listPanels.prefetch();
  const cookieStore = await cookies();

  return (
    <TooltipProvider>
      <HydrateClient>
        <AppShell
          initialInfoClosed={cookieStore.get(INFO_CLOSED_COOKIE)?.value === "1"}
          dailyCheck={getDailyCheck()}
          conversation={
            <ErrorBoundary>
              <HydrationGate fallback={<ConversationSkeleton />}>
                <Conversation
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
