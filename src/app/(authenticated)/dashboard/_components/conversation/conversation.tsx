"use client";

import { useEffect } from "react";
import { trpc } from "~/clients/trpc";
import { useOpenFromNotification } from "../notifications/use-open-from-notification";
import { MessageActions } from "./actions/message-actions";
import { MessageSheets } from "./actions/message-sheets";
import { Composer } from "./composer/composer";
import { Header } from "./header";
import { SearchOverlay } from "./search/search-overlay";
import { connectEngine, forgetEngine } from "./store/engine";
import { useComposerUi } from "./store/use-composer-ui";
import { Thread } from "./thread/thread";
import { useDeepLink } from "./thread/use-deep-link";
import { useTitleCount } from "./thread/use-title-count";
import { VoiceMode } from "./voice/voice-mode";

interface ConversationProps {
  userId: string;
  instanceId: string;
  assistantName: string;
}

/** The whole thread screen: header, thread, waiting bar, composer, and one each of the menu, the sheets, search and voice. */
export function Conversation({
  userId,
  instanceId,
  assistantName,
}: ConversationProps) {
  const utils = trpc.useUtils();
  useEffect(() => connectEngine(instanceId, utils), [instanceId, utils]);
  // It only goes away together with the assistant, which may get a successor.
  useEffect(() => forgetEngine, []);
  useDeepLink();
  useOpenFromNotification();
  useTitleCount();

  // On touch the menu lifts a message out of everything, a reply out of the thread
  const focus = useComposerUi(({ menu, mode }) =>
    menu?.input === "touch"
      ? "menu"
      : mode.type === "reply"
        ? "reply"
        : undefined,
  );

  return (
    <div
      data-focus={focus}
      className="group/focus relative flex h-full flex-col"
    >
      <div
        inert={focus === "reply"}
        className="focus-shift group-data-focus/focus:out-of-focus relative flex min-h-0 flex-1 flex-col"
      >
        <Header assistantName={assistantName} />
        <Thread assistantName={assistantName} />
      </div>
      <Composer userId={userId} />
      <MessageActions />
      <MessageSheets />
      <SearchOverlay />
      <VoiceMode />
    </div>
  );
}
