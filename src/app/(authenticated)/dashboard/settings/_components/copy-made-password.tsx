"use client";

import { KeyRound } from "lucide-react";
import { trpc } from "~/clients/trpc";
import {
  showErrorToast,
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";

interface CopyMadePasswordProps {
  id: string;
  site: string;
}

/** For a password that was made up for them, which they have nowhere else. */
export function CopyMadePassword({ id, site }: CopyMadePasswordProps) {
  const getPassword = trpc.assistant.getMadePassword.useMutation({
    onError: trpcToastOnError,
    // Nothing keeps it here once it is copied.
    gcTime: 0,
  });

  const handleCopy = async () => {
    const asked = getPassword.mutateAsync({ id });
    try {
      // Safari only copies in the tap itself, so it gets the promise.
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": asked.then(
            ({ password }) => new Blob([password], { type: "text/plain" }),
          ),
        }),
      ]);
      showSuccessToast("Password copied");
    } catch {
      const wasFound = await asked.then(
        () => true,
        () => false,
      );
      if (wasFound) showErrorToast("Your browser didn't let me copy it");
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon-touch"
      className="text-muted-foreground"
      aria-label={`Copy the password for ${site}`}
      disabled={getPassword.isPending}
      onClick={() => void handleCopy()}
    >
      <KeyRound className="size-4.5" />
    </Button>
  );
}
