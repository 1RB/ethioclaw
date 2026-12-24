import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { EthioClawChat } from "../_components/chat/trustclaw-chat";
import { EthioClawChatSkeleton } from "../_components/chat/trustclaw-chat.skeleton";
import { requireInstance } from "../_components/require-instance";

export default async function Page() {
  await requireInstance();
  void trpcServer.api.trustclaw.getHistory.prefetchInfinite({ limit: 10 });
  void trpcServer.api.trustclaw.getStreamingMessage.prefetch();

  return (
    <HydrateClient>
      <ErrorBoundary>
        <HydrationGate fallback={<EthioClawChatSkeleton />}><EthioClawChat /></HydrationGate>
      </ErrorBoundary>
    </HydrateClient>
  );
}
