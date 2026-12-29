"use client";

import { trpc } from "~/clients/trpc";
import { AlertDialog } from "~/components/core/confirm-dialog";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";

interface DisconnectButtonProps {
  toolkit: string;
  name: string;
}

export function DisconnectButton({ toolkit, name }: DisconnectButtonProps) {
  const utils = trpc.useUtils();
  const disconnect = trpc.toolkits.disconnect.useMutation({
    onError: trpcToastOnError,
  });
  const isEmail = /mail|outlook/.test(toolkit);
  const isGoogle = /^(gmail|google|youtube)/.test(toolkit);

  const handleDisconnect = async () => {
    try {
      await disconnect.mutateAsync({ toolkit });
      await utils.toolkits.getToolkits.invalidate();
      showSuccessToast(`${name} disconnected`);
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <AlertDialog
      trigger={
        <Button
          variant="ghost"
          size="fit"
          className="text-muted-foreground -mr-3 ml-auto px-3"
          aria-label={`${name} is connected. Disconnect`}
        >
          Disconnect
        </Button>
      }
      title={`Disconnect ${name}?`}
      description={
        <>
          {isEmail
            ? "Your assistant can't read or send your email until you connect it again."
            : `Your assistant can't use ${name} until you connect it again.`}
          {isGoogle && (
            <span className="mt-2 block">
              Google may keep the permission until you remove it in{" "}
              <a
                href="https://myaccount.google.com/connections"
                target="_blank"
                rel="noopener"
                className="text-foreground underline underline-offset-2"
              >
                your Google Account
              </a>
              .
            </span>
          )}
        </>
      }
      confirmLabel="Disconnect"
      isPending={disconnect.isPending}
      onConfirm={handleDisconnect}
    />
  );
}
