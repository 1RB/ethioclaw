"use client";

import { AudioLines, ChevronDown, Search } from "lucide-react";
import {
  ChatHeader,
  ChatIdentity,
  HEADER_CAPSULE,
} from "~/components/core/chat-header";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { SETTINGS_PATH, TODAY_PATH, type DoorPath } from "../shell/screens";
import { useShell } from "../shell/shell-context";
import { useComposerUi } from "./store/use-composer-ui";
import { useDailyLimit } from "./store/use-daily-limit";
import { useConversation } from "./store/use-conversation";
import { useCatCue } from "./use-cat-cue";
import { useWidthGlide } from "./use-width-glide";
import { openVoice } from "./voice/open-voice";
import { useSpeechSupport } from "./voice/use-speech-support";

const BUTTON = "rounded-full";

/**
 * The two doors float over the thread: a tap on the name opens the assistant
 * itself, and Today says how much waits there. Search is at the end.
 */
export function Header({ assistantName }: { assistantName: string }) {
  const { openDoor, openedDoor, closeAll } = useShell();
  const canTalk = useSpeechSupport();
  const isClosed = useDailyLimit() !== null;
  const isOnline = useConversation((state) => state.isOnline);
  const label = useConversation(({ run }) => run?.label ?? null);
  const isRunning = useConversation(({ run }) => run !== null);
  const waiting = useConversation(({ pending }) => pending.length);
  const cue = useCatCue();
  const isSearching = useComposerUi((state) => state.isSearchOpen);

  const status = !isOnline ? "Offline" : (label ?? "AI assistant");
  const waitingText =
    waiting === 1 ? "1 thing waits for you" : `${waiting} things wait for you`;
  // Beside the thread, what opened it closes it again
  const toggle = (door: DoorPath) =>
    openedDoor === door ? closeAll() : openDoor(door);

  const capsuleRef = useWidthGlide<HTMLButtonElement>(
    `${assistantName} ${status}`,
  );

  return (
    <ChatHeader
      className={cn(
        // Above the veil of a reply, since it says what goes on
        "absolute inset-x-0 top-0 z-21 lg:top-1.5",
        // The search field floats in its place there, and is see-through
        isSearching && "max-lg:invisible",
      )}
      actions={
        <>
          <Button
            variant="ghost"
            aria-expanded={openedDoor === TODAY_PATH}
            onClick={() => toggle(TODAY_PATH)}
            className={cn(BUTTON, "text-row h-11 gap-1.5 px-4")}
          >
            Today
            {waiting > 0 && (
              <span className="bg-signal text-signal-foreground text-label flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 tabular-nums">
                <span aria-hidden>{waiting}</span>
                <span className="sr-only">, {waitingText}</span>
              </span>
            )}
          </Button>
          {canTalk && !isClosed && (
            <Button
              variant="ghost"
              size="icon-touch"
              aria-label="Talk"
              title="Talk"
              onClick={openVoice}
              // Phones have it in the menu of the +
              className={cn(BUTTON, "max-lg:hidden")}
            >
              <AudioLines />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-touch"
            aria-label="Search messages"
            title="Search messages"
            aria-keyshortcuts="Control+K Meta+K"
            onClick={() => useComposerUi.setState({ isSearchOpen: true })}
            className={BUTTON}
          >
            <Search />
          </Button>
        </>
      }
    >
      <button
        ref={capsuleRef}
        type="button"
        aria-expanded={openedDoor === SETTINGS_PATH}
        onClick={() => toggle(SETTINGS_PATH)}
        className={cn(
          HEADER_CAPSULE,
          "press focus-visible:ring-ring overflow-hidden outline-none focus-visible:ring-2",
        )}
      >
        <ChatIdentity
          name={assistantName}
          status={status}
          isWorking={isOnline && isRunning}
          cue={cue}
        />
        <span className="sr-only">, settings</span>
        <ChevronDown
          aria-hidden
          className="text-muted-foreground -mr-1.5 size-4 shrink-0"
        />
      </button>
    </ChatHeader>
  );
}
