import type { ReactNode } from "react";
import { AgentMark } from "~/components/core/agent-mark";
import { DEFAULT_ASSISTANT_NAME } from "~/lib/greeting";

/**
 * The header of the conversation for someone who isn't in it yet. It has the
 * sizes of the real one, so that nothing moves when that takes its place.
 */
export function ConversationHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="border-border pt-safe shrink-0 border-b">
      <div className="flex h-13 items-center gap-1 pr-2 pl-3 md:pl-4">
        <div className="flex h-11 min-w-0 items-center gap-2.5 pr-2">
          <AgentMark size={28} />
          <div className="min-w-0">
            <p className="truncate text-base/5 font-semibold">
              {DEFAULT_ASSISTANT_NAME}
            </p>
            <p className="text-muted-foreground text-detail truncate">
              AI assistant
            </p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center">{children}</div>
      </div>
    </header>
  );
}
