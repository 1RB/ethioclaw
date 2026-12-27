import { cn } from "~/lib/utils";

export interface BubbleShape {
  side: "me" | "them";
  joinsAbove: boolean;
  joinsBelow: boolean;
}

/** Colours and corners of a bubble. The corners towards its group are tighter. */
export function getBubbleClass({ side, joinsAbove, joinsBelow }: BubbleShape) {
  return cn(
    "rounded-bubble min-h-10 px-3.5 py-[9px]",
    side === "me"
      ? "bg-bubble-me text-bubble-me-foreground selection:bg-bubble-me-foreground selection:text-bubble-me"
      : "bg-bubble-them text-bubble-them-foreground",
    joinsAbove &&
      (side === "me" ? "rounded-tr-bubble-joined" : "rounded-tl-bubble-joined"),
    joinsBelow &&
      (side === "me" ? "rounded-br-bubble-joined" : "rounded-bl-bubble-joined"),
  );
}
