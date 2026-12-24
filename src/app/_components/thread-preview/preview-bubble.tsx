import { cn } from "~/lib/utils";

interface PreviewBubbleProps {
  from: "me" | "them";
  /** Another bubble of the same side follows. */
  isJoined?: boolean;
  reaction?: string;
  children: React.ReactNode;
}

export function PreviewBubble({
  from,
  isJoined,
  reaction,
  children,
}: PreviewBubbleProps) {
  const isMe = from === "me";

  return (
    <div
      className={cn(
        "text-bubble rounded-bubble relative w-fit max-w-[82%] px-3.5 py-2",
        isMe
          ? "bg-bubble-me text-bubble-me-foreground ml-auto"
          : "bg-bubble-them",
        isJoined &&
          (isMe ? "rounded-br-bubble-joined" : "rounded-bl-bubble-joined"),
      )}
    >
      {children}
      {reaction && (
        <span
          className={cn(
            "bg-background border-border absolute -bottom-3 flex h-6 items-center rounded-full border px-1.5 text-xs",
            isMe ? "right-3" : "left-3",
          )}
        >
          {reaction}
        </span>
      )}
    </div>
  );
}
