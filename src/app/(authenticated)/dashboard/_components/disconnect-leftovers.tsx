"use client";

import { trpc } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";

function joinNames(names: string[]): string {
  const last = names.at(-1) ?? "";
  return names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${last}`
    : last;
}

interface DisconnectLeftoversProps {
  /** Null if Composio didn't say what is connected. */
  names: string[] | null;
}

/** For apps that are still connected after their assistant was deleted. */
export function DisconnectLeftovers({ names }: DisconnectLeftoversProps) {
  const utils = trpc.useUtils();
  const disconnectAll = trpc.toolkits.disconnectAll.useMutation({
    onError: trpcToastOnError,
  });

  const handleRetry = async () => {
    try {
      const result = await disconnectAll.mutateAsync();
      utils.toolkits.getStillConnected.setData(undefined, result);
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-page-title text-balance">
        {names
          ? `Your assistant was deleted, but ${joinNames(names)} ${names.length > 1 ? "are" : "is"} still connected.`
          : "Your assistant was deleted, but its app connections couldn't be checked."}
      </h1>
      <Button
        variant="outline"
        size="touch"
        disabled={disconnectAll.isPending}
        onClick={() => void handleRetry()}
      >
        {disconnectAll.isPending && <Spinner />}
        {names?.length === 1 ? `Disconnect ${names[0]}` : "Disconnect all apps"}
      </Button>
      {disconnectAll.isSuccess && (
        <p role="alert" className="text-muted-foreground text-row">
          That didn&apos;t work. Try again in a moment.
        </p>
      )}
    </div>
  );
}
