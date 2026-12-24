import { ErrorBoundary } from "~/components/core/error-boundary";
import { TooltipProvider } from "~/components/ui/tooltip";
import { trpcServer } from "~/clients/trpc/server";
import { MobileNav } from "./_components/shell/mobile-nav";
import { Sidebar } from "./_components/shell/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { hasInstance } = await trpcServer.api.trustclaw.getStatus();

  // Onboarding runs full screen until there is an assistant to navigate.
  if (!hasInstance) {
    return <main className="h-dvh overflow-y-auto">{children}</main>;
  }

  return (
    <TooltipProvider>
      <div className="flex h-dvh flex-col md:flex-row">
        <ErrorBoundary>
          <Sidebar />
        </ErrorBoundary>
        <main className="min-h-0 min-w-0 flex-1">{children}</main>
        <ErrorBoundary>
          <MobileNav />
        </ErrorBoundary>
      </div>
    </TooltipProvider>
  );
}
