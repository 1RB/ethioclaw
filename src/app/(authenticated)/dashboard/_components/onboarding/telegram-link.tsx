"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { showErrorToast } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";

interface TelegramLinkProps {
  token: string;
  botUsername: string;
  minutesLeft: number;
}

export function TelegramLink({
  token,
  botUsername,
  minutesLeft,
}: TelegramLinkProps) {
  const [copied, setCopied] = useState(false);
  const command = `/start ${token}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch {
      showErrorToast("Copying failed. Select the text and copy it instead.");
    }
  };

  return (
    <div className="text-row">
      <Button asChild className="h-11 px-5">
        <a
          href={`https://t.me/${botUsername}?start=${token}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open Telegram
        </a>
      </Button>
      <p className="text-muted-foreground mt-4 leading-relaxed">
        Press Start in the chat. This page updates when it&apos;s linked.{" "}
        <span aria-live="off">
          The link works for {minutesLeft} more{" "}
          {minutesLeft === 1 ? "minute" : "minutes"}.
        </span>
      </p>
      <p className="text-muted-foreground mt-4">
        On another device, send this to @{botUsername}:
      </p>
      <div className="mt-1 flex items-center gap-2">
        <p className="min-w-0 flex-1 break-all">{command}</p>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0"
          aria-label={copied ? "Copied" : "Copy message"}
          onClick={() => void handleCopy()}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
    </div>
  );
}
