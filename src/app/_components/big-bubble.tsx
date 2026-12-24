import type { ComponentProps } from "react";
import { cn } from "~/lib/utils";

interface BigBubbleProps extends ComponentProps<"div"> {
  from: "me" | "them";
  joinsAbove?: boolean;
  joinsBelow?: boolean;
}

/** The app's bubble with its measures in em, so it keeps its shape at any text size. */
export function BigBubble({
  from,
  joinsAbove,
  joinsBelow,
  className,
  ...props
}: BigBubbleProps) {
  const isMe = from === "me";

  return (
    <div
      className={cn(
        "w-fit rounded-[1.25em] px-[0.875em] py-[0.5625em] leading-[1.3] tracking-[-0.02em] [overflow-wrap:anywhere]",
        isMe
          ? "bg-bubble-me text-bubble-me-foreground ml-auto"
          : "bg-bubble-them text-bubble-them-foreground",
        joinsAbove && (isMe ? "rounded-tr-[0.375em]" : "rounded-tl-[0.375em]"),
        joinsBelow && (isMe ? "rounded-br-[0.375em]" : "rounded-bl-[0.375em]"),
        className,
      )}
      {...props}
    />
  );
}
