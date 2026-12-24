import { Spinner } from "~/components/ui/spinner";
import type { ThreadContext } from "./thread-context";

export function ThreadHeader({ context }: { context?: ThreadContext }) {
  return (
    <div className="text-muted-foreground flex h-12 items-center justify-center">
      {context?.isLoadingOlder && <Spinner />}
    </div>
  );
}
