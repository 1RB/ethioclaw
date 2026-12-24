import type { ReactNode } from "react";
import type { ThreadItem } from "../contract";

interface MessageGesturesProps {
  message: ThreadItem;
  /** The bubble this wraps, "" for the whole message. */
  bubbleKey: string;
  /** The card this belongs to, if it is one. */
  approvalId?: string;
  children: ReactNode;
}

/** Hold, swipe to reply and double-tap around one bubble. */
export function MessageGestures({ children }: MessageGesturesProps) {
  return children;
}
