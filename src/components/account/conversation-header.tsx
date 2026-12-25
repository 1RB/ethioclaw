import type { ReactNode } from "react";
import {
  ChatHeader,
  ChatIdentity,
  HEADER_CAPSULE,
} from "~/components/core/chat-header";
import { DEFAULT_ASSISTANT_NAME } from "~/lib/greeting";

interface ConversationHeaderProps {
  className?: string;
  children?: ReactNode;
}

/**
 * The header of the conversation for someone who isn't in it yet. It has the
 * sizes of the real one, so that nothing moves when that takes its place.
 */
export function ConversationHeader({
  className,
  children,
}: ConversationHeaderProps) {
  return (
    <ChatHeader className={className} actions={children}>
      <div className={HEADER_CAPSULE}>
        <ChatIdentity name={DEFAULT_ASSISTANT_NAME} status="AI assistant" />
      </div>
    </ChatHeader>
  );
}
