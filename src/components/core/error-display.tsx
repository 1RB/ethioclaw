"use client";

import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";

interface ErrorDisplayProps {
  message: string;
  retryText: string;
  onRetry: (() => void) | Omit<string, "refresh"> | "refresh";
}

export function ErrorDisplay({
  message,
  retryText,
  onRetry,
}: ErrorDisplayProps) {
  const router = useRouter();

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-center">
      <p className="text-row max-w-xs text-pretty">{message}</p>
      {typeof onRetry === "function" && (
        <Button variant="outline" size="fit" onClick={onRetry}>
          {retryText}
        </Button>
      )}
      {typeof onRetry === "string" && onRetry !== "refresh" && (
        <Button
          variant="outline"
          size="fit"
          onClick={() => router.push(onRetry)}
        >
          {retryText}
        </Button>
      )}
      {onRetry === "refresh" && (
        <Button variant="outline" size="fit" onClick={() => router.refresh()}>
          {retryText}
        </Button>
      )}
    </div>
  );
}
