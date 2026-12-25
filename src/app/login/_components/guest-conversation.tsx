"use client";

import { useEffect } from "react";
import Link from "next/link";
import { KeyboardShell } from "~/app/(authenticated)/dashboard/_components/shell/keyboard-shell";
import { openAccountPanel } from "~/components/account/account-panel-store";
import { ConversationHeader } from "~/components/account/conversation-header";
import { HEADER_BUTTON } from "~/components/core/chat-header";
import { FirstMessageField } from "~/components/account/first-message-field";
import { FirstMessageStarters } from "~/components/account/first-message-starters";
import { Button } from "~/components/ui/button";
import { saveFirstMessage } from "~/lib/first-message";
import { DEFAULT_ASSISTANT_NAME, greeting } from "~/lib/greeting";
import type { StarterKey } from "~/lib/starters";
import { cn } from "~/lib/utils";

interface GuestConversationProps {
  /** A suggestion that was picked on the page before. It opens the panel. */
  start: StarterKey | null;
  /** They come back from hello without having signed in. It opens the panel. */
  isBackFromHello: boolean;
}

/** The conversation before there is an account: write first, sign up to send it. */
export function GuestConversation({
  start,
  isBackFromHello,
}: GuestConversationProps) {
  useEffect(() => {
    if (start) saveFirstMessage({ start });
    if (start || isBackFromHello) openAccountPanel();
  }, [start, isBackFromHello]);

  return (
    <KeyboardShell>
      <div className="relative flex h-full flex-col">
        <ConversationHeader className="absolute inset-x-0 top-0 z-20">
          <Button
            asChild
            variant="ghost"
            size="touch"
            className={HEADER_BUTTON}
          >
            <Link
              href="/login"
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                event.preventDefault();
                openAccountPanel("sign_in");
              }}
            >
              Sign in
            </Link>
          </Button>
        </ConversationHeader>
        <main className="flex min-h-0 flex-1 flex-col">
          <h1 className="sr-only">Message {DEFAULT_ASSISTANT_NAME}</h1>
          <div className="scroll-pt-chat-header min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="pt-chat-header mx-auto flex min-h-full max-w-[46rem] flex-col justify-end px-3 pb-3 md:px-4">
              {greeting(DEFAULT_ASSISTANT_NAME).map((text, i, all) => (
                <p
                  key={text}
                  className={cn(
                    "bg-bubble-them text-bubble-them-foreground text-bubble rounded-bubble mt-0.5 min-h-10 w-fit max-w-[min(100%-2.75rem,40rem)] px-3.5 py-[9px]",
                    i > 0 && "rounded-tl-bubble-joined",
                    i < all.length - 1 && "rounded-bl-bubble-joined",
                  )}
                >
                  {text}
                </p>
              ))}
              <FirstMessageStarters className="pt-4" />
            </div>
          </div>
          <FirstMessageField
            shouldFocus
            className="mx-auto w-full max-w-[46rem] shrink-0 px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] group-data-[keyboard=open]/shell:pb-2 md:px-4 md:pb-[max(1rem,env(safe-area-inset-bottom))]"
          />
        </main>
      </div>
    </KeyboardShell>
  );
}
