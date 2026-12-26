"use client";

import { AudioLines, Search } from "lucide-react";
import {
  ChatHeader,
  ChatIdentity,
  HEADER_CAPSULE,
} from "~/components/core/chat-header";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useShell } from "../shell/shell-context";
import { useComposerUi } from "./store/use-composer-ui";
import { useDailyLimit } from "./store/use-daily-limit";
import { useConversation } from "./store/use-conversation";
import { useWidthGlide } from "./use-width-glide";
import { openVoice } from "./voice/open-voice";
import { useSpeechSupport } from "./voice/use-speech-support";

const BUTTON = "rounded-full";

/**
 * Who this is and what it is doing, as at the top of any chat: a tap on the name
 * opens Info, and talking and searching are at the other end.
 */
export function Header({ assistantName }: { assistantName: string }) {
  const { openInfo } = useShell();
  const canTalk = useSpeechSupport();
  const isClosed = useDailyLimit() !== null;
  const isOnline = useConversation((state) => state.isOnline);
  const label = useConversation(({ run }) => run?.label ?? null);
  const waiting = useConversation(({ pending }) => pending.length);
  const isSearching = useComposerUi((state) => state.isSearchOpen);

  const waitingText =
    waiting === 1 ? "1 thing waits for you" : `${waiting} things wait for you`;
  const isWaiting = isOnline && label === null && waiting > 0;
  const status = !isOnline
    ? "Offline"
    : (label ?? (waiting === 0 ? "AI assistant" : waitingText));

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
          {canTalk && !isClosed && (
            <Button
              variant="ghost"
              size="icon-touch"
              aria-label="Talk"
              title="Talk"
              onClick={openVoice}
              className={BUTTON}
            >
              <AudioLines />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-touch"
            aria-label="Search messages"
            title="Search messages"
            onClick={() => useComposerUi.setState({ isSearchOpen: true })}
            className={cn(BUTTON, "lg:hidden")}
          >
            <Search />
          </Button>
        </>
      }
    >
      <button
        ref={capsuleRef}
        type="button"
        onClick={openInfo}
        className={cn(
          HEADER_CAPSULE,
          "press focus-visible:ring-ring overflow-hidden outline-none focus-visible:ring-2",
        )}
      >
        <ChatIdentity
          name={assistantName}
          status={status}
          isWorking={isOnline && label !== null}
          isUrgent={isWaiting}
          badge={
            waiting > 0 && (
              <span className="bg-signal ring-background absolute top-0 right-0 size-2.5 rounded-full ring-2">
                {!isWaiting && <span className="sr-only">{waitingText}</span>}
              </span>
            )
          }
        />
      </button>
    </ChatHeader>
  );
}
