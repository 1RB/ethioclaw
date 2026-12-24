import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { requireInstance } from "../_components/require-instance";
import { CrewClient } from "./_components/crew-client";
import Loading from "./loading";

export const metadata = { title: "Crew" };

export default async function Page() {
  await requireInstance();
  void trpcServer.api.assistant.listCrew.prefetch();

  return (
    <HydrateClient>
      <ErrorBoundary>
        <HydrationGate fallback={<Loading />}>
          <CrewClient />
        </HydrationGate>
      </ErrorBoundary>
    </HydrateClient>
  );
}
