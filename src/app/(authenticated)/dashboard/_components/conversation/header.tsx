"use client";

import { AudioLines, CalendarDays, Search, Settings } from "lucide-react";
import {
  ChatHeader,
  ChatIdentity,
  HEADER_CAPSULE,
} from "~/components/core/chat-header";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { SETTINGS_PATH, TODAY_PATH, type DoorPath } from "../shell/screens";
import { trpc } from "~/clients/trpc";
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
 * Who it is at the start, and at the end what leads away from the thread: Today,
 * which says how much waits there, Talk, Search and Settings.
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

  // Their money, so it shows for as long as it goes there
  const { data: usage } = trpc.trustclaw.getTodayUsage.useQuery();
  const idle = usage?.ownKeyReason ? "Using your API key" : "AI assistant";
  const status = !isOnline ? "Offline" : (label ?? idle);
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
            className={cn(BUTTON, "text-row h-11 gap-1.5 px-3 md:px-4")}
          >
            <CalendarDays aria-hidden className="min-[22.5rem]:hidden" />
            <span className="max-[22.5rem]:sr-only">Today</span>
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
          <Button
            variant="ghost"
            size="icon-touch"
            aria-label="Settings"
            title="Settings"
            aria-expanded={openedDoor === SETTINGS_PATH}
            onClick={() => toggle(SETTINGS_PATH)}
            className={BUTTON}
          >
            <Settings />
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
      </button>
    </ChatHeader>
  );
}
