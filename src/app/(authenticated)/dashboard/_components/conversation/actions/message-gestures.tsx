"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Reply } from "lucide-react";
import { cn } from "~/lib/utils";
import { startReply } from "../composer/composer-focus";
import type { ThreadItem } from "../contract";
import { useDailyLimit } from "../store/use-daily-limit";
import {
  bindMessageGestures,
  type MessageGestureHandlers,
} from "./bind-message-gestures";
import { getBubbleAttributes } from "./bubble-element";
import { canReactTo, canReplyTo } from "./can-respond";
import { openMenu } from "./menu-origin";
import { useReact } from "./use-react";

interface MessageGesturesProps {
  message: ThreadItem;
  /** The bubble this wraps, "" for the whole message. */
  bubbleKey: string;
  /** The card this belongs to, if it is one. */
  approvalId?: string;
  /** The first of the files it shows, if the assistant sent them. */
  fileId?: string;
  /** Goes on the box around the bubble, which is what decides its width. */
  className?: string;
  children: ReactNode;
}

function hasSelectionIn(el: HTMLElement): boolean {
  const selection = window.getSelection();
  return (
    !!selection && !selection.isCollapsed && selection.containsNode(el, true)
  );
}

/**
 * Hold, swipe to reply, double-tap and right-click around one bubble. It is a
 * positioned box: put the bubble and its ReactionBadge inside, and widths on
 * `className`. Other code finds the bubble by its data attributes.
 */
export function MessageGestures({
  message,
  bubbleKey,
  approvalId,
  fileId,
  className,
  children,
}: MessageGesturesProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);
  const react = useReact();
  const isClosed = useDailyLimit() !== null;

  const target = { messageId: message.id, bubbleKey, approvalId, fileId };
  const handlersRef = useRef<MessageGestureHandlers>(null);
  handlersRef.current = {
    onHold: message.unsent ? null : () => openMenu(target, "touch"),
    onSwipe: !isClosed && canReplyTo(message) ? () => startReply(target) : null,
    onDoubleTap:
      canReactTo(message) && !approvalId
        ? () => react(message, target, "❤️")
        : null,
  };

  useEffect(() => {
    if (!boxRef.current || !arrowRef.current) return;
    return bindMessageGestures(
      boxRef.current,
      arrowRef.current,
      () =>
        handlersRef.current ?? {
          onHold: null,
          onSwipe: null,
          onDoubleTap: null,
        },
    );
  }, []);

  const handleContextMenu = (event: MouseEvent<HTMLDivElement>) => {
    const { target: pressed, nativeEvent, currentTarget } = event;
    const isNative =
      message.unsent !== null ||
      hasSelectionIn(currentTarget) ||
      (nativeEvent instanceof PointerEvent &&
        nativeEvent.pointerType === "touch") ||
      (pressed instanceof Element &&
        pressed.closest("a, img, input, textarea"));
    if (isNative) return;
    event.preventDefault();
    openMenu(target, "pointer", { x: event.clientX, y: event.clientY });
  };

  return (
    <div
      ref={boxRef}
      {...getBubbleAttributes(target)}
      onContextMenu={handleContextMenu}
      className={cn(
        "bubble-touch bubble-press relative isolate min-w-0",
        className,
      )}
    >
      <span
        ref={arrowRef}
        aria-hidden
        className="bg-muted text-muted-foreground data-armed:bg-primary data-armed:text-primary-foreground pointer-events-none absolute top-1/2 left-1 -z-10 -mt-4 flex size-8 items-center justify-center rounded-full opacity-0 data-armed:animate-[arrow-pop_240ms_var(--spring-pop)]"
      >
        <Reply className="size-4" />
      </span>
      {children}
    </div>
  );
}
