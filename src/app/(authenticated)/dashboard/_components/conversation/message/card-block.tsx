import { cn } from "~/lib/utils";
import { ApprovalCard } from "../../approval/approval-card";
import { HoverActions } from "../actions/hover-actions";
import { MessageGestures } from "../actions/message-gestures";
import type { ThreadItem } from "../contract";
import { useHasCat } from "../thread/cat-card";

interface CardBlockProps {
  message: ThreadItem;
  approvalId: string;
}

/** A request in the thread. The cat on it is held, swiped and lifted with it. */
export function CardBlock({ message, approvalId }: CardBlockProps) {
  const hasCat = useHasCat(approvalId);

  return (
    <div className="group/bubble relative max-w-[40rem]">
      <MessageGestures
        message={message}
        bubbleKey=""
        approvalId={approvalId}
        className="rounded-panel w-full"
      >
        <ApprovalCard id={approvalId} hasCat={hasCat} />
      </MessageGestures>
      {/* In the corner of the card, also under the cat */}
      <div
        className={cn(
          "absolute right-2",
          hasCat ? "top-[calc(40*var(--cat-px)+0.5rem)]" : "top-2",
        )}
      >
        <HoverActions message={message} bubbleKey="" approvalId={approvalId} />
      </div>
    </div>
  );
}
