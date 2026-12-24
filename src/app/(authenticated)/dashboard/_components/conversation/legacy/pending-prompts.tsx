"use client";

import { ArrowUp, X } from "lucide-react";
import { Button } from "~/components/ui/button";
import type { PendingPrompt } from "../../pending-prompt-store";

interface PendingPromptsProps {
  prompts: PendingPrompt[];
  /** After an error nothing is sent by itself, so each can be sent by hand. */
  isPaused: boolean;
  onSend: (prompt: PendingPrompt) => void;
  onCancel: (id: number) => void;
}

export function PendingPrompts({
  prompts,
  isPaused,
  onSend,
  onCancel,
}: PendingPromptsProps) {
  return (
    <section
      aria-label="Waiting to be sent"
      className="mx-auto w-full max-w-[46rem] shrink-0 px-4 pb-2 md:px-6"
    >
      <p className="text-muted-foreground text-sm">
        {isPaused ? "Not sent yet" : "Up next"}
      </p>
      <ul className="divide-border max-h-40 divide-y overflow-y-auto">
        {prompts.map((pending) => (
          <li key={pending.id} className="flex items-center gap-1">
            <p className="min-w-0 flex-1 truncate text-sm">{pending.prompt}</p>
            {isPaused && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Send now: ${pending.prompt.slice(0, 80)}`}
                title="Send now"
                className="text-muted-foreground size-11 md:size-9"
                onClick={() => onSend(pending)}
              >
                <ArrowUp />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Don't send: ${pending.prompt.slice(0, 80)}`}
              title="Don't send"
              className="text-muted-foreground size-11 md:size-9"
              onClick={() => onCancel(pending.id)}
            >
              <X />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
