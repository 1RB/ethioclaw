"use client";

import { X } from "lucide-react";
import { letRoomGlide } from "../store/thread-signals";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversationActions } from "../store/use-conversation-actions";

const CHIPS = ["Wrong", "Too long", "Not what I asked"];

const close = () => useComposerUi.setState({ feedbackFor: null });

/** Offered after a 👎. A chip goes out as a message that quotes the reply. */
export function FeedbackChips() {
  const target = useComposerUi((state) => state.feedbackFor);
  const { send } = useConversationActions();
  if (!target) return null;

  const { messageId, bubbleKey, approvalId } = target;
  return (
    <div
      role="group"
      aria-label="What was wrong with it?"
      className="flex items-center pb-2 transition-opacity duration-120 starting:opacity-0"
    >
      <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto mask-r-from-[calc(100%-16px)] py-1 pr-4 [scrollbar-width:none]">
        {CHIPS.map((text) => (
          <button
            key={text}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              letRoomGlide();
              close();
              send({ text, quote: { id: messageId, bubbleKey, approvalId } });
            }}
            className="press glass hover:bg-accent focus-visible:ring-ring text-row pointer-events-auto h-11 shrink-0 rounded-full px-3.5 outline-none focus-visible:ring-2 focus-visible:ring-inset pointer-fine:h-9"
          >
            {text}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onMouseDown={(event) => event.preventDefault()}
        onClick={close}
        className="press glass text-muted-foreground hover:text-foreground focus-visible:ring-ring pointer-events-auto flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
      >
        <X className="size-5" />
      </button>
    </div>
  );
}
