"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import Link from "next/link";
import {
  showErrorToast,
  showSuccessToast,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";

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
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(null);
  const command = `/start ${token}`;

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      showErrorToast("Couldn't copy. Select the command and copy it by hand.");
      return;
    }
    setCopied(true);
    showSuccessToast("Copied");
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setCopied(false), 2000);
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
      <div className="bg-muted flex items-center gap-2 rounded-md py-1 pr-1 pl-3">
        <code className="text-row min-w-0 flex-1 break-all">{command}</code>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Copy command"
          onClick={() => void handleCopy()}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
      <p className="text-muted-foreground text-row flex items-center gap-2">
        <Spinner />
        Waiting for your message
      </p>
    </div>
  );
}
