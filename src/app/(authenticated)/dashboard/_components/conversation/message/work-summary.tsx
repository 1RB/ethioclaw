import { ChevronRight } from "lucide-react";
import { cn } from "~/lib/utils";
import { useComposerUi } from "../store/use-composer-ui";

interface WorkSummaryProps {
  messageId: string;
  text: string;
  className?: string;
}

/** The quiet line of what a reply looked at. It opens every step. */
export function WorkSummary({ messageId, text, className }: WorkSummaryProps) {
  return (
    <button
      type="button"
      onClick={() =>
        useComposerUi.setState({
          sheet: { type: "steps", target: { messageId, bubbleKey: "" } },
        })
      }
      className={cn(
        "press text-muted-foreground hover:text-foreground focus-visible:ring-ring text-detail relative flex max-w-full items-center gap-0.5 rounded-sm text-left outline-none after:absolute after:-inset-x-1 after:-inset-y-3 focus-visible:ring-2",
        className,
      )}
    >
      <span className="min-w-0 truncate">{text}</span>
      <ChevronRight aria-hidden className="size-3.5 shrink-0" />
    </button>
  );
}
