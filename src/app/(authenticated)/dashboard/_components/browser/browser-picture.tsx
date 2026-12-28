"use client";

import { AssistantFace } from "~/components/core/assistant-face";
import { cn } from "~/lib/utils";
import { LivePointer } from "./live-pointer";
import { LiveScreen } from "./live-screen";
import { StillPicture } from "./still-picture";
import type { useReplyBrowser } from "./use-reply-browser";

interface BrowserPictureProps {
  messageId: string;
  browser: ReturnType<typeof useReplyBrowser>;
  isPaused?: boolean;
}

/** The page of a reply: its own light until it is there, live, and then still. */
export function BrowserPicture({
  messageId,
  browser: { live, isLive, hasControl, still },
  isPaused,
}: BrowserPictureProps) {
  const { status, size, pointer } = live;
  return (
    <>
      {isLive && !size && (
        <span className="absolute inset-0 flex items-center justify-center">
          <AssistantFace
            size={44}
            isWorking={!isPaused}
            className="scale-(--unscale,1)"
          />
        </span>
      )}
      <LiveScreen
        messageId={messageId}
        isPaused={isPaused}
        className={cn(isLive && status === "lost" && "data-drawn:opacity-50")}
      />
      {still && (
        <StillPicture
          key={still.updatedAt.getTime()}
          messageId={messageId}
          still={still}
        />
      )}
      {isLive && size && !hasControl && status === "live" && (
        <LivePointer pointer={pointer} size={size} />
      )}
    </>
  );
}
