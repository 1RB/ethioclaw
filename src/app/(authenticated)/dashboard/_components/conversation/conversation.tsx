"use client";

import { useEffect } from "react";
import { trpc } from "~/clients/trpc";
import { BrowserViewLayer } from "../browser/browser-view-layer";
import { useAssistantName } from "../use-assistant-name";
import { useOpenFromNotification } from "../notifications/use-open-from-notification";
import { MessageActions } from "./actions/message-actions";
import { MessageSheets } from "./actions/message-sheets";
import { Composer } from "./composer/composer";
import { Header } from "./header";
import { ReplyVeil } from "./composer/reply-veil";
import { isThreadVeiled } from "./store/is-thread-veiled";
import { LiveAnnouncer } from "./thread/live-announcer";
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
  assistantName: initialName,
}: ConversationProps) {
  const utils = trpc.useUtils();
  const assistantName = useAssistantName(initialName);
  useEffect(() => connectEngine(instanceId, utils), [instanceId, utils]);
  // It only goes away together with the assistant, which may get a successor.
  useEffect(() => forgetEngine, []);
  useDeepLink();
  useOpenFromNotification();
  useTitleCount();

  const isVeiled = useComposerUi(isThreadVeiled);
  const isReplying = useComposerUi(
    ({ mode }) => mode.type === "reply" && !mode.isPeeking,
  );

  return (
    <div
      data-veiled={isVeiled || undefined}
      className="relative flex h-full flex-col"
    >
      <div className="relative flex min-h-0 flex-1 flex-col">
        <Header assistantName={assistantName} />
        <div className="contents" inert={isReplying}>
          <Thread assistantName={assistantName} />
        </div>
      </div>
      {/* Out here, since nothing inside of an inert thread is read out */}
      <LiveAnnouncer assistantName={assistantName} />
      <ReplyVeil />
      <Composer userId={userId} assistantName={assistantName} />
      <MessageActions />
      <MessageSheets />
      <SearchOverlay />
      <VoiceMode />
      <BrowserViewLayer />
    </div>
  );
}
