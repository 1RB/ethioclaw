import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without these names, tailwind-merge takes `text-bubble` for a colour and drops
// it next to `text-foreground`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "bubble",
        "name",
        "page-title",
        "section",
        "row",
        "card-title",
        "detail",
        "label",
        "clock",
      ],
      radius: ["control", "bubble", "bubble-joined", "panel", "field"],
      ease: ["spring-ui", "spring-sheet", "spring-pop"],
      shadow: ["overlay"],
      animate: [
        "bubble-send",
        "bubble-in",
        "reaction-in",
        "screen-in",
        "screen-out",
        "pane-in",
        "dot",
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
