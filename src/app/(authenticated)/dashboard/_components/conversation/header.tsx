"use client";

import { PanelRight, Search } from "lucide-react";
import {
  ChatHeader,
  ChatIdentity,
  HEADER_BUTTON,
  HEADER_CAPSULE,
} from "~/components/core/chat-header";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useShell } from "../shell/shell-context";
import { useComposerUi } from "./store/use-composer-ui";
import { useConversation } from "./store/use-conversation";
import { useWidthGlide } from "./use-width-glide";

/** Who this is and what it is doing. It opens Info. */
export function Header({ assistantName }: { assistantName: string }) {
  const { isPaneOpen, openInfo, closePane } = useShell();
  const isOnline = useConversation((state) => state.isOnline);
  const label = useConversation(({ run }) => run?.label ?? null);
  const waiting = useConversation(({ pending }) => pending.length);
  const status = isOnline ? (label ?? "AI assistant") : "Offline";

  const isSearching = useComposerUi((state) => state.isSearchOpen);

  const capsuleRef = useWidthGlide<HTMLButtonElement>(
    `${assistantName} ${status}`,
  );

  return (
    <ChatHeader
      className={cn(
        "absolute inset-x-0 top-0 z-20",
        // The search field floats in its place there, and is see-through
        isSearching && "max-lg:invisible",
      )}
      actions={
        <>
          <Button
            variant="ghost"
            size="icon-touch"
            aria-label="Search messages"
            title="Search messages"
            onClick={() => useComposerUi.setState({ isSearchOpen: true })}
            className={cn(HEADER_BUTTON, "lg:hidden")}
          >
            <Search />
          </Button>
          <Button
            variant="ghost"
            size="icon-touch"
            aria-label="Info"
            title="Info"
            aria-pressed={isPaneOpen}
            onClick={isPaneOpen ? closePane : openInfo}
            className={cn(
              HEADER_BUTTON,
              "max-lg:hidden",
              isPaneOpen && "bg-accent",
            )}
          >
            <PanelRight />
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
          hasMore
          badge={
            waiting > 0 && (
              <span className="bg-signal ring-background absolute top-0 right-0 size-2.5 rounded-full ring-2">
                <span className="sr-only">
                  {waiting === 1
                    ? "One thing waits for you."
                    : `${waiting} things wait for you.`}
                </span>
              </span>
            )
          }
        />
      </button>
    </ChatHeader>
  );
}
