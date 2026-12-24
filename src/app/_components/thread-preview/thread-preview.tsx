import { Mic, Plus } from "lucide-react";
import { AgentMark } from "~/components/core/agent-mark";
import { PreviewApproval } from "./preview-approval";
import { PreviewBubble } from "./preview-bubble";

/** Static picture of the conversation. Nothing in it is interactive. */
export function ThreadPreview() {
  return (
    <figure className="mx-auto w-full max-w-[25rem]">
      <div
        role="img"
        aria-label="Preview of a conversation: a request to move a call, two short replies, and an email waiting to be sent, edited or skipped."
        className="border-border bg-background overflow-hidden rounded-[2rem] border select-none"
      >
        <div className="border-border flex h-14 items-center gap-2.5 border-b px-4">
          <span className="bg-bubble-them flex size-8 items-center justify-center rounded-full">
            <AgentMark size={16} />
          </span>
          <p className="text-name">EthioClaw</p>
        </div>
        <div className="space-y-0.5 px-3 pt-5 pb-3">
          <PreviewBubble from="me" isJoined>
            Move my 3 pm with Priya to Thursday
          </PreviewBubble>
          <PreviewBubble from="me" reaction="👍">
            and let her know
          </PreviewBubble>
          <div className="h-5" />
          <PreviewBubble from="them" isJoined>
            Thursday at 3 is free for you.
          </PreviewBubble>
          <PreviewBubble from="them">
            Here&apos;s the email. I&apos;ll move the event once you send it.
          </PreviewBubble>
          <div className="pt-1.5">
            <PreviewApproval />
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 pt-1 pb-4">
          <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
            <Plus className="size-5" />
          </span>
          <span className="border-input text-muted-foreground text-bubble flex h-10 flex-1 items-center justify-between rounded-full border pr-3 pl-4">
            Message
            <Mic className="size-5" />
          </span>
        </div>
      </div>
      <figcaption className="text-muted-foreground text-detail mt-4 text-center">
        Sample conversation
      </figcaption>
    </figure>
  );
}
