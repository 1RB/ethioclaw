import { ArrowUp } from "lucide-react";
import { PreviewApproval } from "./preview-approval";
import { PreviewBrief } from "./preview-brief";
import { PreviewPanel } from "./preview-panel";
import { PreviewSidebar } from "./preview-sidebar";
import { PreviewTodo } from "./preview-todo";

/** Static picture of the Home screen. Nothing in it is interactive. */
export function HomePreview() {
  return (
    <figure className="mt-14 md:mt-20">
      <div
        role="img"
        aria-label="Preview of the Home screen: an email waiting for approval, a daily brief, a to-do and a training panel."
        className="border-border bg-background flex overflow-hidden rounded-2xl border select-none"
      >
        <PreviewSidebar />
        <div className="min-w-0 flex-1 px-4 py-8 sm:px-8 md:py-10">
          <div className="mx-auto max-w-2xl space-y-10">
            <div>
              <p className="text-2xl leading-tight font-semibold tracking-tight">
                Good morning, Alex
              </p>
              <p className="text-muted-foreground mt-2 text-sm">
                Monday, March 9
              </p>
              <div className="border-input bg-card mt-6 flex items-center justify-between rounded-2xl border p-2 pl-4">
                <p className="text-muted-foreground truncate">
                  What can EthioClaw do for you?
                </p>
                <span className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-xl opacity-50">
                  <ArrowUp className="size-4" />
                </span>
              </div>
            </div>
            <PreviewApproval />
            <PreviewBrief />
            <div className="grid gap-10 sm:grid-cols-2">
              <PreviewTodo />
              <PreviewPanel />
            </div>
          </div>
        </div>
      </div>
      <figcaption className="text-muted-foreground mt-4 text-sm">
        Product preview with sample content.
      </figcaption>
    </figure>
  );
}
