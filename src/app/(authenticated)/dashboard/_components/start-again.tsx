"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "~/clients/trpc";
import { leaveAccountPanel } from "~/components/account/account-panel-store";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { DisconnectLeftovers } from "./disconnect-leftovers";

/** For someone who deleted their assistant. Only their tap makes a new one. */
export function StartAgain() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const { data } = trpc.toolkits.getStillConnected.useQuery(undefined, {
    // Deleting just told us. Later visits ask.
    staleTime: Infinity,
  });
  const startAgain = trpc.trustclaw.startAgain.useMutation({
    onError: trpcToastOnError,
  });

  // They can arrive here from the sign-in in the panel
  useEffect(() => void leaveAccountPanel(), []);

  const handleStart = async () => {
    try {
      await startAgain.mutateAsync();
      // Nothing of the last assistant may show in the new one
      void utils.invalidate(undefined, { refetchType: "none" });
      router.refresh();
    } catch {
      // trpcToastOnError already told the user
    }
  };
  const isBusy = startAgain.isPending || startAgain.isSuccess;
  const isAllGone = data?.stillConnected?.length === 0;

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-start justify-center gap-6 px-5 py-10">
      {data && !isAllGone ? (
        <DisconnectLeftovers names={data.stillConnected} />
      ) : (
        <h1 className="text-page-title text-balance">
          {isAllGone
            ? "Your assistant and its app connections were deleted."
            : "Your assistant was deleted."}
        </h1>
      )}
      <Button size="touch" disabled={isBusy} onClick={() => void handleStart()}>
        {isBusy && <Spinner />}
        Start again
      </Button>
    </main>
  );
}
