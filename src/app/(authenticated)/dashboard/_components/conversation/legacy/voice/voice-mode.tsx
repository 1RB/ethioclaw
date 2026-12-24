"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import type { ChatStatus } from "ai";
import { AgentMark } from "~/components/core/agent-mark";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog";
import { cn } from "~/lib/utils";
import { useVoiceSession } from "./use-voice-session";

const LABELS = {
  listening: { title: "Listening", hint: "Tap when you're done" },
  thinking: { title: "Thinking", hint: "Tap to stop" },
  speaking: { title: "Speaking", hint: "Tap to interrupt" },
  paused: { title: "Paused", hint: "Tap to talk" },
} as const;

interface VoiceModeProps {
  status: ChatStatus;
  reply: string;
  hasApproval: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  onClose: () => void;
}

export function VoiceMode({
  status,
  reply,
  hasApproval,
  onSend,
  onStop,
  onClose,
}: VoiceModeProps) {
  const { phase, heard, answer, problem, handleTap } = useVoiceSession({
    status,
    reply,
    onSend,
    onStop,
  });
  const tapRef = useRef<HTMLButtonElement>(null);
  const { title, hint } = LABELS[phase];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          tapRef.current?.focus();
        }}
        className="inset-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:max-w-none"
      >
        <div className="flex justify-end">
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="End voice conversation"
              className="size-11 rounded-full [&_svg]:size-5"
            >
              <X />
            </Button>
          </DialogClose>
        </div>

        <button
          ref={tapRef}
          type="button"
          onClick={handleTap}
          className="focus-visible:ring-ring mx-auto flex w-full max-w-[34rem] flex-1 flex-col items-center justify-center rounded-2xl outline-none focus-visible:ring-2"
        >
          <AgentMark
            size={96}
            working={phase === "thinking"}
            className={cn(
              "transition-colors duration-200",
              phase === "listening" && "text-signal",
              phase === "paused" && "text-muted-foreground",
            )}
          />
          <DialogTitle asChild aria-live="polite" className="mt-8 text-xl">
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription asChild className="mt-1.5 text-base">
            <span>{hint}</span>
          </DialogDescription>
        </button>

        <div className="mx-auto flex h-48 w-full max-w-[34rem] flex-col items-center gap-4 text-center">
          {problem ? (
            <p role="alert" className="text-destructive text-base">
              {problem}
            </p>
          ) : (
            <p
              className={cn(
                "min-h-0 overflow-y-auto text-base leading-relaxed break-words whitespace-pre-line",
                phase === "thinking" && "text-muted-foreground",
              )}
            >
              {heard || answer}
            </p>
          )}
          {hasApproval && phase !== "thinking" && (
            <Button className="h-11 shrink-0" onClick={onClose}>
              Review in chat
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
