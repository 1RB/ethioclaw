import { ThinkingIndicator } from "../assistant-message/thinking-indicator";
import { isBusy } from "../is-busy";
import type { ThreadContext } from "./thread-context";

export function ThreadFooter({ context }: { context?: ThreadContext }) {
  const isWaiting =
    context !== undefined &&
    isBusy(context.status) &&
    context.lastMessage?.role === "user";

  return (
    <div className="mx-auto min-h-8 w-full max-w-[46rem] px-4 pb-6 md:px-6">
      {isWaiting && (
        <div className="pt-6">
          <ThinkingIndicator />
        </div>
      )}
    </div>
  );
}
