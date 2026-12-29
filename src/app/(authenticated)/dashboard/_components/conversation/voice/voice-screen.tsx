"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { ActingFace } from "~/components/core/cat/acting-face";
import { loadSheet } from "~/components/core/cat/load-sheet";
import { showTrpcErrorToast } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog";
import { cn } from "~/lib/utils";
import { focusRegion } from "../../shell/focus-region";
import { useCloseWatcher } from "../actions/use-close-watcher";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";
import { useDailyLimit } from "../store/use-daily-limit";
import { getVoiceTurn } from "./get-voice-turn";
import { useVoiceSession } from "./use-voice-session";

const LABELS = {
  listening: { title: "Listening", hint: "Tap when you're done" },
  thinking: { title: "Working on it", hint: "Tap to stop" },
  speaking: { title: "Speaking", hint: "Tap to interrupt" },
  paused: { title: "Paused", hint: "Tap to talk" },
} as const;

const DEAF = { title: "I can't hear you", hint: "Tap to try again" };

interface VoiceScreenProps {
  onClose: () => void;
}

/** A spoken conversation over the thread, which fills up underneath. */
export function VoiceScreen({ onClose }: VoiceScreenProps) {
  const { send, stop, jumpTo } = useConversationActions();
  const turn = useConversation(useShallow(getVoiceTurn));
  const messageId = useConversation(
    ({ cards }) =>
      (turn.approvalId && cards[turn.approvalId]?.messageId) ?? null,
  );
  const { phase, heard, answer, problem, isDeaf, handleTap } = useVoiceSession({
    ...turn,
    onSend: (text) => send({ text }),
    onStop: () => void stop().catch(showTrpcErrorToast),
  });
  const tapRef = useRef<HTMLButtonElement>(null);
  // The focus set as it opens counts as visible, also after a tap
  const [hasKeyboard, setHasKeyboard] = useState(false);
  const { title, hint } =
    problem && isDeaf && phase === "paused" ? DEAF : LABELS[phase];
  const step = useConversation(({ run }) => run?.act ?? null);
  const act = problem
    ? "problem"
    : phase === "thinking"
      ? (step ?? "working")
      : phase === "listening"
        ? "listening"
        : null;
  useCloseWatcher(true, onClose);

  // Once the connection is gone, the picture for it can't be fetched any more
  useEffect(() => void loadSheet("problem", "large"), []);

  // The last reply is spoken to its end first
  const isClosed = useDailyLimit() !== null;
  const isOver = isClosed && (phase === "listening" || phase === "paused");
  useEffect(() => {
    if (isOver) onClose();
  }, [isOver, onClose]);

  const review = () => {
    onClose();
    if (!messageId || !turn.approvalId) return;
    void jumpTo({
      messageId,
      bubbleKey: "",
      approvalId: turn.approvalId,
    }).catch(showTrpcErrorToast);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        onKeyUp={() => setHasKeyboard(true)}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          tapRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          // What opened it is gone by now. Not the field: that brings up the keyboard.
          event.preventDefault();
          if (document.activeElement !== document.body) return;
          focusRegion(document.querySelector("main"));
        }}
        className="pt-safe bg-background inset-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:max-w-none"
      >
        <div className="flex justify-end pt-2">
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon-touch"
              aria-label="End voice conversation"
              className="rounded-full"
            >
              <X />
            </Button>
          </DialogClose>
        </div>

        <button
          ref={tapRef}
          type="button"
          onClick={handleTap}
          className="group/tap mx-auto flex min-h-0 w-full max-w-[34rem] flex-1 flex-col items-center justify-center outline-none"
        >
          <ActingFace
            size={128}
            cue={{ act, afterMs: phase === "thinking" ? 350 : 0 }}
            isWorking={phase === "thinking"}
            className={cn(
              "ring-signal/0 ring-offset-background ring-4 ring-offset-4 transition-[opacity,box-shadow] duration-200",
              phase === "listening" && "ring-signal",
              phase === "paused" && "opacity-60",
              hasKeyboard && "group-focus-visible/tap:ring-ring",
            )}
          />
          <DialogTitle asChild aria-live="polite" className="mt-8 text-xl">
            <span>{title}</span>
          </DialogTitle>
          {problem ? (
            <>
              <DialogDescription
                asChild
                className="text-destructive mt-1.5 max-w-[22rem] text-base text-balance"
              >
                <span role="alert">{problem}</span>
              </DialogDescription>
              <span className="text-muted-foreground text-row mt-3">
                {hint}
              </span>
            </>
          ) : (
            <DialogDescription asChild className="mt-1.5 text-base">
              <span>{hint}</span>
            </DialogDescription>
          )}
        </button>

        <div className="mx-auto flex h-48 w-full max-w-[34rem] shrink-0 flex-col items-center gap-4 text-center">
          <p
            className={cn(
              "min-h-0 overflow-y-auto text-base leading-relaxed break-words whitespace-pre-line empty:hidden",
              phase === "thinking" && "text-muted-foreground",
            )}
          >
            {heard || answer}
          </p>
          {turn.approvalId && phase !== "thinking" && (
            <Button
              variant={problem ? "outline" : "default"}
              size="touch"
              className="shrink-0"
              onClick={review}
            >
              Review in chat
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
