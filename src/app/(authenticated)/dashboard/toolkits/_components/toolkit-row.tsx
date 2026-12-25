"use client";

import { useEffect, useState } from "react";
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
import { DisconnectButton } from "./disconnect-button";
import { ToolkitLogo } from "./toolkit-logo";

type Toolkit = RouterOutputs["toolkits"]["getToolkits"]["items"][number];

export function ToolkitRow({ toolkit }: { toolkit: Toolkit }) {
  /** The link was opened and the browser is on its way. */
  const [isLeaving, setIsLeaving] = useState(false);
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
      setIsLeaving(true);
      window.location.assign(redirectUrl);
    } catch {
      // trpcToastOnError already told the user
    }
  };

  // Going back can bring this page back just as it was
  useEffect(() => {
    if (!isLeaving) return;
    const handleReturn = () => setIsLeaving(false);
    window.addEventListener("pageshow", handleReturn);
    return () => window.removeEventListener("pageshow", handleReturn);
  }, [isLeaving]);

  const isConnecting = getAuthLink.isPending || isLeaving;

  return (
    <li className="border-border flex min-h-17 flex-wrap items-center gap-x-3 gap-y-2 border-b py-3">
      <ToolkitLogo name={toolkit.name} logo={toolkit.logo} />
      <p className="text-row line-clamp-2 min-w-0 grow basis-16 font-medium break-words">
        {toolkit.name}
      </p>
      {toolkit.connected ? (
        <DisconnectButton toolkit={toolkit.slug} name={toolkit.name} />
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
