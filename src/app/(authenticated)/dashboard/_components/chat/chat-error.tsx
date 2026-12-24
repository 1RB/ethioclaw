"use client";

import { useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import { SendRefusedError } from "./send-refused-error";

function describe(error: Error | undefined, isStillRunning: boolean): string {
  if (isStillRunning) return "Your assistant is still working on this.";
  if (error instanceof SendRefusedError) return error.message;
  // fetch() reports a lost connection as a TypeError
  return error instanceof TypeError
    ? "The connection dropped before the reply finished."
    : "Something went wrong before the reply finished.";
}

interface ChatErrorProps {
  error: Error | undefined;
  isStillRunning: boolean;
  onRetry: () => Promise<void>;
}

export function ChatError({ error, isStillRunning, onRetry }: ChatErrorProps) {
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    await onRetry();
    setIsRetrying(false);
  };

  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-[46rem] items-center justify-between gap-3 px-4 pb-2 md:px-6"
    >
      <p
        className={cn(
          "min-w-0 text-sm",
          isStillRunning ? "text-muted-foreground" : "text-destructive",
        )}
      >
        {describe(error, isStillRunning)}
      </p>
      <Button
        type="button"
        variant="outline"
        className="h-11 md:h-9"
        disabled={isRetrying}
        onClick={() => void handleRetry()}
      >
        {isRetrying ? <Spinner /> : <RotateCw />}
        {isStillRunning ? "Check again" : "Retry"}
      </Button>
    </div>
  );
}
