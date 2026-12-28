"use client";

import { useState, type Ref } from "react";
import { MessageSquarePlus } from "lucide-react";
import { AssistantFace } from "~/components/core/assistant-face";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { HandBackNote } from "./hand-back-note";
import type { StepQueue } from "./step-queue";
import { TypeBar, type TypeBarHandle } from "./type-bar";

interface ViewControlsProps {
  /** Without a page there is nothing to take over. */
  page: "open" | "opening" | "gone" | "unknown";
  hasControl: boolean;
  /** A finger can't type on the page itself. */
  isTouch: boolean;
  /** They pressed something already, so they know how it goes. */
  hasActed: boolean;
  isLost: boolean;
  asked: string | null;
  doing: string;
  changing: "taking" | "giving" | null;
  steps: StepQueue;
  typeBarRef: Ref<TypeBarHandle>;
  handBackRef: Ref<HTMLButtonElement>;
  onTakeOver: () => void;
  onHandBack: (note?: string) => void;
}

/** What stands below the page: what happens there, and who has it. */
export function ViewControls({
  page,
  hasControl,
  isTouch,
  hasActed,
  isLost,
  asked,
  doing,
  changing,
  steps,
  typeBarRef,
  handBackRef,
  onTakeOver,
  onHandBack,
}: ViewControlsProps) {
  const [isNoting, setIsNoting] = useState(false);

  if (!hasControl) {
    const isTaking = changing === "taking";
    return (
      <>
        <p role="status" className="text-row min-w-0 flex-1 max-lg:sr-only">
          {asked ?? doing}
        </p>
        {page === "open" || page === "opening" ? (
          <Button
            size="touch"
            disabled={isTaking || page === "opening"}
            // Only where they were asked to is it the thing to do next
            variant={asked || isTaking ? "default" : "ghost"}
            className={cn(
              "h-12 w-full rounded-full lg:w-auto lg:px-6",
              !asked && !isTaking && "raised hover:bg-(--air-bubble)",
            )}
            onClick={onTakeOver}
          >
            {isTaking && <AssistantFace size={20} isWorking />}
            {isTaking ? "Taking over…" : "Take over"}
          </Button>
        ) : (
          <p className="text-muted-foreground text-detail flex min-h-12 items-center justify-center text-center">
            {page === "gone" && "This is how it looked last"}
          </p>
        )}
      </>
    );
  }

  if (isNoting) {
    return (
      <HandBackNote
        isBusy={changing === "giving"}
        onCancel={() => setIsNoting(false)}
        onDone={onHandBack}
      />
    );
  }
  return (
    <>
      {isTouch ? (
        <div className="pb-2 lg:flex-1 lg:pb-0">
          {/* Its place stays, or the page would move under the next tap */}
          <p
            aria-hidden={hasActed && !isLost}
            className={cn(
              "text-muted-foreground text-detail pb-2 text-center transition-opacity duration-200 lg:hidden",
              hasActed && !isLost && "opacity-0",
            )}
          >
            {isLost
              ? "Connection lost. Trying again…"
              : "Drag to look around, pinch to zoom, hold to move things"}
          </p>
          <TypeBar ref={typeBarRef} steps={steps} />
        </div>
      ) : (
        <p
          role="status"
          className="text-row text-muted-foreground min-w-0 flex-1 max-lg:pb-2"
        >
          {isLost
            ? "Connection lost. Trying again…"
            : "It's yours. Click, scroll and type on the page."}
        </p>
      )}
      <div className="flex shrink-0 gap-2">
        <Button
          variant="ghost"
          size="icon-touch"
          aria-label="Hand back with a note"
          className="size-12 rounded-full"
          onClick={() => setIsNoting(true)}
        >
          <MessageSquarePlus />
        </Button>
        <Button
          ref={handBackRef}
          size="touch"
          disabled={changing !== null}
          className="h-12 flex-1 rounded-full lg:px-6"
          onClick={() => onHandBack()}
        >
          Hand back
        </Button>
      </div>
    </>
  );
}
