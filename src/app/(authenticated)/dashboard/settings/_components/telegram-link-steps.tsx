"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import Link from "next/link";
import {
  showErrorToast,
  showSuccessToast,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { useCopied } from "./use-copied";

interface TelegramLinkStepsProps {
  token: string;
  botUsername: string;
  minutesLeft: number;
}

export function TelegramLinkSteps({
  token,
  botUsername,
  minutesLeft,
}: TelegramLinkStepsProps) {
  const { isCopied, showCopied } = useCopied();
  const command = `/start ${token}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      showErrorToast("Couldn't copy. Select the command and copy it by hand.");
      return;
    }
    showCopied();
    showSuccessToast("Copied");
  };

  return (
    <div className="space-y-4">
      <p className="text-row">
        Send this command to{" "}
        <Link
          href={`https://t.me/${botUsername}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium underline underline-offset-4"
        >
          @{botUsername}
          <ExternalLink className="size-3" />
        </Link>{" "}
        on Telegram within {minutesLeft}{" "}
        {minutesLeft === 1 ? "minute" : "minutes"}.
      </p>
      <div className="bg-muted rounded-control flex items-center gap-2 py-1 pr-1 pl-3">
        <code className="text-row min-w-0 flex-1 break-all">{command}</code>
        <Button
          variant="ghost"
          size="icon-touch"
          aria-label="Copy command"
          onClick={() => void handleCopy()}
        >
          {isCopied ? (
            <Check className="size-4.5" />
          ) : (
            <Copy className="size-4.5" />
          )}
        </Button>
      </div>
      <p className="text-muted-foreground text-row flex items-center gap-2">
        <Spinner />
        Waiting for your message
      </p>
    </div>
  );
}
