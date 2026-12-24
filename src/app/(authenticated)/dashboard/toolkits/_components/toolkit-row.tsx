"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import {
  showErrorToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { getPreviousPath } from "../../_components/shell/screen-history";
import { THREAD_PATH } from "../../_components/shell/screens";
import { ToolkitLogo } from "./toolkit-logo";

type Toolkit = RouterOutputs["toolkits"]["getToolkits"]["items"][number];

export function ToolkitRow({ toolkit }: { toolkit: Toolkit }) {
  const router = useRouter();
  const getAuthLink = trpc.toolkits.getAuthLink.useMutation({
    onError: trpcToastOnError,
  });

  const handleConnect = async () => {
    try {
      const { redirectUrl } = await getAuthLink.mutateAsync({
        toolkit: toolkit.slug,
        // Opened from the conversation, so signing in ends there too
        returnTo: getPreviousPath() === THREAD_PATH ? "thread" : "apps",
      });
      if (!/^https?:\/\//i.test(redirectUrl)) {
        showErrorToast("That sign-in link isn't valid");
        return;
      }
      router.push(redirectUrl);
    } catch {
      // trpcToastOnError already told the user
    }
  };

  // Stays busy after success, because the browser is leaving for the sign-in.
  const isConnecting = getAuthLink.isPending || getAuthLink.isSuccess;

  return (
    <li className="border-border flex min-h-17 flex-wrap items-center gap-x-3 gap-y-2 border-b py-3">
      <ToolkitLogo name={toolkit.name} logo={toolkit.logo} />
      <p className="text-row line-clamp-2 min-w-0 grow basis-16 font-medium break-words">
        {toolkit.name}
      </p>
      {toolkit.connected ? (
        <span className="text-muted-foreground text-row ml-auto flex shrink-0 items-center gap-1.5">
          <Check className="size-4" />
          Connected
        </span>
      ) : toolkit.noAuth ? (
        <span className="text-muted-foreground text-row ml-auto shrink-0">
          Ready to use
        </span>
      ) : (
        <Button
          variant="outline"
          className="ml-auto h-11 pointer-fine:h-9"
          aria-label={`Connect ${toolkit.name}`}
          disabled={isConnecting}
          onClick={() => void handleConnect()}
        >
          {isConnecting && <Spinner />}
          Connect
        </Button>
      )}
    </li>
  );
}
