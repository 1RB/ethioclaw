"use client";

import { useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";

interface ChatErrorProps {
  error: Error;
  onRetry: () => Promise<void>;
}

export function ChatError({ error, onRetry }: ChatErrorProps) {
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
      <p className="text-destructive min-w-0 text-sm">
        {/* fetch() reports a lost connection as a TypeError */}
        {error instanceof TypeError
          ? "The connection dropped before the reply finished."
          : "Something went wrong before the reply finished."}
      </p>
      <Button
        type="button"
        variant="outline"
        className="h-11 md:h-9"
        disabled={isRetrying}
        onClick={() => void handleRetry()}
      >
        {isRetrying ? <Spinner /> : <RotateCw />}
        Retry
      </Button>
    </div>
  );
}
